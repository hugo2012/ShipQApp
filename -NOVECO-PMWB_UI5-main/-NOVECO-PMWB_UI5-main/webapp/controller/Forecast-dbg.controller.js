sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"../utils/Util",
	"sap/ui/model/Filter",
	"../utils/serverMessages",
	"com/noveco/pmwb/custom/Input",
	"../utils/persoUtils",
	"../utils/constParam",
	"sap/ui/core/Fragment",
	"sap/m/MessageBox",

], function (Controller, Util, Filter, srvMessages, Input, persoUtils, constParam, Fragment, MessageBox) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.Forecast", {

		onInit: function () {

			sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onTabSelected, this);
			sap.ui.getCore().getEventBus().subscribe("Main", "RefreshForecast", this.onRefreshForecast, this);
			sap.ui.getCore().getEventBus().subscribe("ProjectReset", "Open", this.onOpenNew, this);
			sap.ui.getCore().getEventBus().subscribe("settings", "Init", this.layoutInit, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);

			sap.ui.getCore().getEventBus().subscribe("Main", "EditToggle", this.editToggle, this);

			this._oModel = new sap.ui.model.json.JSONModel();

			this._uiModel = this.getOwnerComponent().getModel("headerModel");

			this._f4Model = new sap.ui.model.json.JSONModel();
			this._f4Model.setSizeLimit(10000);

			this.getView().setModel(this._oModel);
			this.getView().setModel(this._uiModel, "header");
			this.getView().setModel(this._f4Model, "f4Model");

			this._uiModel.setProperty("/fcastTab", {});

			const fcTable = this.byId("idTableForecast");

			fcTable.bindRows({
				path: "/rows",
				parameters: {
					arrayNames: ["nodes"]
				}
			});

			fcTable.getModel().setProperty("/edit", false);

			fcTable.attachBrowserEvent("keydown", function (event) {
				Util.mapEnterToF2(event);
			});

			this.initPoFragment();

			this._perso_loaded = false;
		},

		onExit: function () {
			sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onTabSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("Main", "RefreshForecast", this.onRefreshForecast, this);
			sap.ui.getCore().getEventBus().unsubscribe("ProjectReset", "Open", this.onOpenNew, this);
			sap.ui.getCore().getEventBus().unsubscribe("settings", "Init", this.layoutInit, this);
			sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this);
		},

		editToggle: function (c, e, d) {
			if (Util.navigationCheck("TAB_FORECAST")) {
				const allocations = this._oModel.getProperty("/oData") && !!this._oModel.getProperty("/oData").find(x => x.RcAllocExists);
				if (allocations && d.edit) {
					const resBudle = this.getOwnerComponent().getModel("i18n").getResourceBundle();
					Util.showMsg(resBudle.getText("ResourceAllocationExists"), "Warning");
				}
				this.setChangeMode(d.edit);
			}
		},

		layoutInit: function (event) {
			this._oModel.setProperty("/profiles", Util.getTableVariants());
			this.setTableColumns(Util.getTableColumns("PO01"), "idTablePO", "NOVECO.UI5_PMWB_SRV.Commitments", "columns_po", this._poTable);

			const defaultProfile = Util.getTableColumns("PO01")[0] ? Util.getTableColumns("PO01")[0].Variant : null;
			const btn = sap.ui.core.Fragment.byId("fragmentPO", "idVariantTablePO");
			Util.defaultProfile(btn, defaultProfile, this);
		},

		onReset: function () {
			const skipList = ["columns_po", "columns"];
			if (this._dialog) {
				this._dialog.destroy();
				this._dialog = null;
			}

			Util.resetModel(this._oModel, skipList);
			this._saved = null;
		},

		initPoFragment: function () {

			if (!this._poFragment) {
				Fragment.load({
					id: "fragmentPO",
					name: "com.noveco.pmwb.view.f.ForecastPO",
					controller: this
				}).then(function (poFragment) {
					this._poFragment = poFragment;
					this._poFragment.setModel(this._oModel);
					this._poFragment.setModel(this._uiModel, "header");

					this._poTable = sap.ui.core.Fragment.byId("fragmentPO", "idTablePO");
					this._poTable.bindRows({
						path: "/rows_po",
						parameters: {
							arrayNames: ["nodes"]
						}
					});
				}.bind(this));
			}
		},

		onDDSelectionChange: function (oEvent) {

			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/backendfunction", {
				method: "GET",
				urlParameters: {
					Action: "CUR_TYPE",
					Name: oEvent.getSource().data("FieldName"),
					Value: oEvent.getSource().getSelectedKey()
				},
				success: function (oData) {
					Promise.all([this.commitPromise()]).
						then(function (results) {
							Util.setBusyTabPanel(false);
						});
				}.bind(this)
			});
		},

		onOpenNew: function (event) {

			this.byId("idRollUp").setPressed(false);
			this.byId("idFilterOn").setPressed(false);

			const oDataModel = this.getOwnerComponent().getModel("mainModel");
			const oFilter = [];
			oFilter.push(new Filter("TableName", sap.ui.model.FilterOperator.EQ, "CELM"));
			oDataModel.read("/ColumnSet", {
				filters: oFilter,
				success: function (oData) {
					const oColumns = Util.sortColumns(oData.results);
					this.setTableColumns(oColumns, "idTableForecast", "NOVECO.UI5_PMWB_SRV.Forecast", "columns", this.byId("idTableForecast"));
					Util.defaultProfile("idVarianTableForecast", oColumns[0].Variant, this);
				}.bind(this),
				error: function () { }
			});
			this.f4_data();
		},

		onOpenPopover: function (oEvent) {

			let sHandle;
			const tableId = oEvent.getParameter("id");
			if (tableId.includes("TableForecast")) {
				sHandle = "CELM";
			}
			else if (tableId.includes("TablePO")) {
				sHandle = "PO01";
			}
			else if (tableId.includes("idVarianTreeTable")) {
				sHandle = "CMNT";
			}
			else {
				return;
			}

			const oFilter = [];
			oFilter.push(new Filter("Handle", sap.ui.model.FilterOperator.EQ, sHandle));
			persoUtils.onOpenPopover(oEvent, this, oFilter);

		},
		onSelectProfile: function (profile, sHandle) {
			let sTableId, sMetaData, sColPath;
			if (sHandle === "CELM") {
				sTableId = "idTableForecast";
				sMetaData = "NOVECO.UI5_PMWB_SRV.Forecast";
				sColPath = "columns";
			} else if (sHandle === "PO01") {
				sTableId = "idTablePO";
				sMetaData = "NOVECO.UI5_PMWB_SRV.Commitments";
				sColPath = "columns_po";
			} else if (sHandle === "CMNT") {
				sTableId = "idCommentsTable";
				sMetaData = "NOVECO.UI5_PMWB_SRV.ForecastComments";
				sColPath = "columns_comm";
			} else {
				return;
			}

			const sTabVariant = profile;

			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/getProfile", {
				method: "GET",
				urlParameters: {
					report: "/NOVECO/EPM_WORKBENCH",
					handle: sHandle,
					variant: sTabVariant
				},
				success: function (oData, response) {
					const oColumns = Util.sortColumns(oData.results);
					this.setTableColumns(oColumns, sTableId, sMetaData, sColPath, this.byId(sTableId));
				}.bind(this),
				error: function (oError) { }
			});
		},

		onCommentDialog: function (event, textValue) {
			let cellValue, sId, commentTableCall;
			if (typeof event === "object") {
				sId = event.getSource().getId();
				const oCell = sap.ui.getCore().byId(sId);
				cellValue = oCell.getProperty("value");
				commentTableCall = event.getSource().getParent().getId().includes("idCommentsTable");
			} else {
				sId = event;
				cellValue = textValue;
			}
			const editable = !commentTableCall && this.getView().getModel().getProperty("/edit");
			const dialog = new sap.m.Dialog({
				title: "Edit Comments",
				type: "Message",
				contentWidth: "900px",
				resizable: true,
				draggable: true,
				content: [
					new sap.m.TextArea("confirmDialogTextarea", {
						width: "100%",
						placeholder: "Add note (optional)",
						value: cellValue,
						growing: true,
						rows: 15,
						editable
					})
				],
				beginButton: new sap.m.Button({
					text: "Ok",
					type: "Accept",
					press: function () {
						const sText = sap.ui.getCore().byId("confirmDialogTextarea").getValue();
						sap.ui.getCore().byId(sId).fireChange({
							newValue: sText
						});
						dialog.close();
					}
				}),
				...editable ? {
					endButton: new sap.m.Button({
						text: "Cancel",
						type: "Reject",
						press: () => dialog.close()
					})
				} : {},
				afterClose: function () {
					dialog.destroy();
				}
			})
				.addStyleClass("sapUiSizeCompact")
				.addStyleClass("intervalDialog")
				.addStyleClass("maxTextHeight");

			dialog.open();

		},

		onForcastSelect: function (event) {

			const oTable = this.byId("idTableForecast");
			const selRows = oTable.getSelectedIndices();

			const selData = selRows.reduce(function (acc, row) {
				if (!oTable.getBinding("rows").getContextByIndex(row).getObject().Objnr) { return acc; }
				acc.Objnr.push(oTable.getBinding("rows").getContextByIndex(row).getObject().Objnr);
				acc.Kstar.push(oTable.getBinding("rows").getContextByIndex(row).getObject().Kstar);
				return acc;
			}, {
				Objnr: [],
				Kstar: []
			});

			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/backendfunction", {
				method: "GET",
				urlParameters: {
					Action: "INDEX_CHANGE",
					Name: "FCAST",
					Value: JSON.stringify(selData)
				},
				success: function (oData, response) { }
			});
		},

		onRefreshForecast: function (event) {
			this.fillTable();
			this.getOwnerComponent().getModel("mainModel").submitChanges({
				success: this._successOnSubmitChanges(this) //modelUpdate
			});
		},

		onTabSelected: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_FORECAST")) {
				return;
			}

			Util.setGlobalVar("T1-ACTIVETAB", "TAB_FORECAST", this.getOwnerComponent().getModel("mainModel"));
			this.setChangeMode(Util.editMode());
			this.fillTable();
			this.byId("idTableForecast").clearSelection();
		},

		onTreeRowSelected: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_FORECAST")) {
				return;
			}
			this.fillTable();
			this.byId("idTableForecast").clearSelection();
		},

		fillTable: function (fcastOnly = false) {

			const oModel = this.getOwnerComponent().getModel("mainModel");
			const fcastPromise = new Promise(function (resolve, reject) {

				oModel.read("/ForecastTabSet", {
					success: function (oData) {
						let filteredData;
						this._oModel.setProperty("/oData", oData.results);

						if (this.byId("idFilterOn").getPressed()) {
							filteredData = oData.results.filter(row => row.Acpos !== "OVERHEAD");
						} else {
							filteredData = oData.results;
						}
						this.buildTableData();
						const isRollUp = this.byId("idRollUp").getPressed();
						if (!isRollUp) {
							this._oModel.setProperty("/rows", Util.doGroup1(["Posid"], filteredData, this._oModel.oData.columns));
						}
						else {
							this._oModel.setProperty("/rows", Util.doGroup1(["Acpos"], filteredData, this._oModel.oData.columns));
						}
						this.showHideFields();
						resolve(true);
					}.bind(this),
					error: function () {
						Util.setBusyTabPanel(false);
						reject(true);
					}
				});
			}.bind(this));

			Promise.all([
				fcastPromise,
				this.commitPromise(fcastOnly)
			]).
				then(function (results) {
					Util.setBusyTabPanel(false);
				});

		},

		onTogglePurchaseOder: function (oEvent) {
			this._poButtonSet = this.byId("idPOForecast").getPressed();
			if (this._poButtonSet) {
				if (this.byId("idSplitter").getContentAreas().length === 1) { this.byId("idSplitter").addContentArea(this._poFragment); }
			} else {
				this.byId("idSplitter").removeContentArea(this._poFragment);
			}
		},

		commitPromise: function (noUpdate = false) {

			const oModel = this.getOwnerComponent().getModel("mainModel");
			return new Promise(function (resolve, reject) {
				if (noUpdate) { resolve(true); }

				oModel.read("/CommitmentsSet", {
					success: function (oData) {
						if (oData.results.length === 0 || !this._uiModel.getProperty("/toolBar/showPoList")) {
							this._uiModel.setProperty("/fcastTab/poVisible", false);
							this.byId("idSplitter").removeContentArea(this._poFragment);
						} else {
							this._uiModel.setProperty("/fcastTab/poVisible", true);
							if (this.byId("idPOForecast").getPressed() && this.byId("idSplitter").getContentAreas().length === 1) { this.byId("idSplitter").addContentArea(this._poFragment); }
							else if (!this.byId("idPOForecast").getPressed() && this.byId("idSplitter").getContentAreas().length === 2) { this.byId("idSplitter").removeContentArea(this._poFragment); }
						}
						this.commitDataLoaded = true;
						this._oModel.setProperty("/rows_po", Util.doGroup1(["Posid"], oData.results, this._oModel.oData.columns_po));
						resolve(true);
					}.bind(this),
					error: function () {
						Util.setBusyTabPanel(false);
						reject(true);
					}
				});
			}.bind(this));
		},

		buildTableData: function (sGroup) {

			return this._oModel.oData.oData.map(function (a) {
				switch (a.ExceptionIndicator) {
					case "@5B@":
						a.ExceptionIndicator = "Success";
						a.ExpectionIcon = "sap-icon://circle-task-2";
						break;
					case "@1B@":
						a.ExceptionIndicator = "Error";
						a.ExpectionIcon = "sap-icon://alert";
						break;
					case "@5C@":
						a.ExceptionIndicator = "Error";
						a.ExpectionIcon = "sap-icon://circle-task-2";
						break;
					case "@5D@":
						a.ExceptionIndicator = "Warning";
						a.ExpectionIcon = "sap-icon://circle-task-2";
						break;
					default:
						a.ExceptionIndicator = "None";
						a.ExpectionIcon = null;
				}
			});

		},

		onButtonPressed: function (oEvent) {
			this.fillTable(true);

			const oTable = this.byId("idTableForecast");
			const subFilter = [];

			subFilter.push(new sap.ui.model.Filter("Katyp", sap.ui.model.FilterOperator.NE, "41"));
			subFilter.push(new sap.ui.model.Filter("_sumRow", sap.ui.model.FilterOperator.EQ, true));
			const oFilter = new sap.ui.model.Filter({
				filters: subFilter,
				and: false
			});

			if (this.byId("idFilterOn").getId() === oEvent.getParameter("id")) {
				if (oEvent.getParameter("pressed")) {
					oTable.getBinding("rows").filter(oFilter);
				} else {
					const aColumns = oTable.getColumns();
					for (const element of aColumns) {
						oTable.filter(element, null);
					}
					oTable.getBinding("rows").filter([], "Application");
				}
			}
		},

		setChangeMode: function (bEdit) {
			this.getView().getModel().setProperty("/edit", bEdit);
		},

		handleValueHelp: function (oEvent) {
			const sInputValue = oEvent.getSource().getValue();
			this.inputId = oEvent.getSource().getId();
			// create value help dialog
			if (!this._valueHelpDialog) {
				this._valueHelpDialog = sap.ui.xmlfragment(
					"com.noveco.pmwb.view.f.ce_f4_dialog",
					this
				);
				this.getView().addDependent(this._valueHelpDialog);
				this._valueHelpDialog.setModel(this._f4Model);
			}
			this._f4Model.setProperty("/items", this._f4Model.getProperty(oEvent.getSource().data()?.src));
			this._valueHelpDialog.getBinding("items").filter([new Filter(
				"key",
				sap.ui.model.FilterOperator.Contains, sInputValue
			)]);

			// open value help dialog filtered by the input value
			this._valueHelpDialog.open(sInputValue);
		},

		_handleValueHelpSearch: function (evt) {
			const sValue = evt.getParameter("value");
			const oFilter = new Filter(
				"key",
				sap.ui.model.FilterOperator.Contains, sValue
			);
			evt.getSource().getBinding("items").filter([oFilter]);
		},

		_handleValueHelpClose: function (evt) {
			const oSelectedItem = evt.getParameter("selectedItem");
			if (oSelectedItem) {
				const productInput = this.byId(this.inputId);
				productInput.setValue(oSelectedItem.getTitle());
				if (this.inputId.includes("inputValCat")) {
					this.valCatChange(evt);
				}
			}
			evt.getSource().getBinding("items").filter([]);
		},

		handleValueHelp_type: function (oEvent) {
			const sInputValue = oEvent.getSource().getValue();

			this.inputIdType = oEvent.getSource().getId();
			// create value help dialog
			if (!this._valueHelpDialog_type) {
				this._valueHelpDialog_type = sap.ui.xmlfragment(
					"com.noveco.pmwb.view.f.ce_f4_type_dialog",
					this
				);
				this.getView().addDependent(this._valueHelpDialog_type);
			}

			// create a filter for the binding
			this._valueHelpDialog_type.getBinding("items").filter([new Filter(
				"Ktopl",
				sap.ui.model.FilterOperator.Contains, sInputValue
			)]);

			// open value help dialog filtered by the input value
			this._valueHelpDialog_type.open(sInputValue);
		},

		_handleValueHelpSearch_type: function (evt) {
			const sValue = evt.getParameter("value");
			const oFilter = new Filter(
				"Ktopl",
				sap.ui.model.FilterOperator.Contains, sValue
			);
			evt.getSource().getBinding("items").filter([oFilter]);
		},

		_handleValueHelpClose_type: function (evt) {
			const oSelectedItem = evt.getParameter("selectedItem");
			if (oSelectedItem) {
				const productInput = this.byId(this.inputIdType);
				productInput.setValue(oSelectedItem.getTitle());
			}
			evt.getSource().getBinding("items").filter([]);
		},

		addCostElement: function (jsonCostElements) {

			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/backendfunction", {
				method: "GET",
				urlParameters: {
					Action: "FCAST_COST_ADD",
					Name: "FCAST_COST_ADD",
					Value: jsonCostElements,
				},
				success: function (oData, response) {
					this.fillTable();
				}.bind(this)

			});
		},

		onAddButtonPress: function (oEvent) {

			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/backendfunction", {
				method: "GET",
				urlParameters: {
					Action: "FCAST_POSITION_CHECK",
					Name: "FCAST_POSITION_CHECK",
					Value: "X"
				},
				success: (oData) => {
					if (oData.results[0].Value === "ERROR") { return; }
					const acpos = oData.results[0]?.Name.includes("ACPOS");
					const res = oData.results[0]?.Name.includes("RES");
					const kstar = oData.results[0]?.Name.includes("KSTAR");

					this._f4Model.setProperty("/visible", { acpos, res, kstar });

					const dialog = new sap.m.Dialog({
						id: "idAddCost",
						contentWidth: "500px",
						title: this.getOwnerComponent().getModel("i18n").getResourceBundle().getText("screen-AddNewCostingLine"),
						type: "Standard",
						resizable: false,
						stretch: false,
						content: new sap.ui.xmlfragment(this.getView().getId(), "com.noveco.pmwb.view.f.AddCostElement", this),
						beginButton: new sap.m.Button({
							text: "OK",
							press: () => {
								const visibleIinputs = this._f4Model.getProperty("/visible");
								const kstarValue = visibleIinputs.kstar ? this.byId(this.getView().getId() + "--inputCostElement").getValue() : null;
								const acposValue = visibleIinputs.acpos ? this.byId(this.getView().getId() + "--inputValCat").getValue() : null;
								const resName = visibleIinputs.res ? this.byId(this.getView().getId() + "--inputResName").getValue() : null;

								if (kstarValue || acposValue || resName) {
									this.addCostElement(JSON.stringify({ kstar: kstarValue, acpos: acposValue, resName }));
								}
								dialog.close();
							}
						}),
						endButton: new sap.m.Button({
							text: "Cancel",
							press: function () {
								dialog.close();
							}
						}),
						afterClose: function () {
							dialog.destroy();
						}
					});
					dialog.setModel(this._f4Model);

					const globalModel = this.getOwnerComponent().getModel("mainModel");

					globalModel.read("/CostElementsSet", {
						success: ({ results }) => {
							this._f4Model.setProperty("/cost", results.map(x => ({ ...x, key: x.Kstar, value: x.Ktext })));
						},
						error: function () { }
					});
					globalModel.read("/f4acposSet", {
						success: ({ results }) => {
							this._f4Model.setProperty("/valcat", results.map(x => ({ ...x, key: x.acpos, value: x.ktext })));
						},
						error: function () { }
					});
					this._f4Model.setProperty("/resname", []);
					dialog.open();
				},
				error: function (oError) { }
			});
		},

		valCatChange: function (oEvent) {
			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/backendfunction", {
				method: "GET",
				urlParameters: {
					Action: "SET_GLOBAL_VAR",
					Name: "GV_ADD_ACPOS",
					Value: oEvent.getParameter("selectedItem").getTitle()
				},
				success: (oData) => {
					this.getOwnerComponent().getModel("mainModel").read("/f4resnameSet", {
						success: ({ results }) => {
							console.log(results);
							this._f4Model.setProperty("/resname", results.map(x => ({ ...x, key: x.resName, value: x.resName })));
						},
						error: function () { }
					});
				}
			});
		},

		onActionBtn: function (oEvent) {

			const sObjnr = Util.getObjnr();

			let oObjnrList = "",
				oKstarList = "";

			const selectedRows = this.byId("idTableForecast").getSelectedIndices();
			if (selectedRows.length !== 0) {
				selectedRows.forEach((index) => {
					const row = this.byId("idTableForecast").getBinding("rows").getContextByIndex(index).getObject();
					if (oObjnrList && row.Objnr) {
						oObjnrList += ",";
						oKstarList += ",";
					}
					if (row.Objnr) {
						oObjnrList += row.Objnr;
					}
					if (row.Kstar) {
						oKstarList += row.Kstar;
					}
				});
			}

			const oUrlParameters = Util.initFcastChgParam();
			oUrlParameters.Objnr = sObjnr;

			oUrlParameters.Parameter1 = oKstarList;
			oUrlParameters.Action = oEvent.getSource().data("Action");
			oUrlParameters.Parameter2 = oObjnrList;

			const oModel = this.getOwnerComponent().getModel("mainModel");

			if (oUrlParameters.Action === "BUDGCOPY") {
				MessageBox.information(`${Util.resText("P35")}?`, {
					title: Util.resText("P35"),
					actions: [MessageBox.Action.YES, MessageBox.Action.NO],
					emphasizedAction: MessageBox.Action.NO,
					onClose: (sAction) => {
						if (sAction === MessageBox.Action.YES) {
							srvMessages.show("Loading");
							oModel.callFunction(
								"/actionForecast", {
								method: "GET",
								urlParameters: oUrlParameters,
								success: (oData) => {
									srvMessages.hide();
									this.fillTable();
									this.byId("idTableForecast").clearSelection();
									this._successOnSubmitChanges(this);
								},
								error: (oError) => {
									srvMessages.hide();
								}
							});
						}
					},
					dependentOn: this.getView()
				});
			} else {
				oModel.callFunction(
					"/actionForecast", {
					method: "GET",
					urlParameters: oUrlParameters,
					success: (oData) => {

						if (oUrlParameters.Action === "DETAIL_CTC") {
							if (selectedRows.length !== 0) {
								const oNavTabBar = Util.getIconTabBar();
								oNavTabBar?.setSelectedKey("TAB_DET_CTC_PLAN");
								oNavTabBar?.fireSelect();
							}
						} else {
							this.fillTable();
							this.byId("idTableForecast").clearSelection();
							this._successOnSubmitChanges(this);
						}
						srvMessages.hide();
					},
					error: function (oError) {
						srvMessages.hide();
					}
				});
			}
		},

		f4_data: function () {

			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/f4DetFcastLookup", {
				method: "GET",
				urlParameters: {
					name: "LSTAR"
				},
				success: function (oData) {

					this._oModel.setProperty("/lstar", oData.results);
				}.bind(this),
				error: function () { }
			});

			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/f4DetFcastLookup", {
				method: "GET",
				urlParameters: {
					name: "KOSTL"
				},
				success: function (oData) {

					this._oModel.setProperty("/kostl", oData.results);
				}.bind(this),
				error: function () { }
			});
		},

		onRollUpPressed: function (oEvent) {

			let sValue;
			const sObjnr = Util.getObjnr();

			if (oEvent.getParameter("pressed")) {
				sValue = "X";
			} else {
				sValue = " ";
			}

			const oUrlParameters = Util.initFcastChgParam();
			oUrlParameters.Objnr = sObjnr;
			oUrlParameters.Key = sObjnr.padStart(22, " ").padEnd(39, " ");
			oUrlParameters.Action = "ROLLUP";
			oUrlParameters.ActionValue = sValue;
			oUrlParameters.ActionField = "GCL_SCREEN->ML_CONFIG-ROLLUP_ON";

			const oModel = this.getOwnerComponent().getModel("mainModel");

			oModel.callFunction(
				"/actionForecast", {
				method: "GET",
				urlParameters: oUrlParameters,
				success: (oData, response) => {
					this.fillTable();
				},
				error: function (oError) { }
			});
		},

		showHideFields: function () {
			const isRollUp = this.byId("idRollUp").getPressed();

			if (isRollUp) {
				if (!this._saved) {
					this._saved = JSON.stringify(this._oTPCidTableForecast._getCurrentTablePersoData());
					const profile = JSON.parse(this._saved);
					profile.aColumns.map(function (row) {
						if (row.id.includes("Posid") || row.id.includes("ActName") || row.id.includes("WbsDescr")) {
							row.visible = false;
						}
					});
					this._oTPCidTableForecast.setAutoSave(false);
					this._oTPCidTableForecast.getPersoService().changePersoData(profile)
						.done(
							function () {
								this._oTPCidTableForecast.refresh();
							}.bind(this));
				}
			} else if (this._saved && this._oTPCidTableForecast) {
				this._oTPCidTableForecast.getPersoService().changePersoData(JSON.parse(this._saved));
				this._oTPCidTableForecast.refresh();
				this._saved = null;
				this._oTPCidTableForecast.setAutoSave(true);
			}
		},

		_successOnSubmitChanges: function (oEvent) {

			sap.ui.getCore().getEventBus().publish("main", "updateModel", this);

		},

		onPersoButtonPressed: function (oEvent) {
			const idTable = oEvent.getSource().getParent().data("persoId");
			if (this["_oTPC" + idTable]) { this["_oTPC" + idTable].openDialog(persoUtils.get_oTPC_dialog_params()); }
		},

		onPersoRestore: function (oEvent) {
			const id = oEvent.getSource().getParent().data("persoId");
			const perso = this["_oTPC" + id];
			const param = constParam.persoHandle.call(this, id);
			perso.getPersoService().delPersData();
			perso.getPersoService().selectProfile(this._oModel.oData[param.colPath].find(x => x.TableName === param.handle).Variant, param,
				this);

		},

		setTableColumns: function (oData, sTableId, sMetaTable, sColumnDataPath, oTable, bSaveLayout) {
			const param = {
				oData: oData,
				oModel: this._oModel,
				tableId: sTableId,
				metaTable: sMetaTable,
				columnDataPath: sColumnDataPath,
				oTable: oTable,
				bSave: bSaveLayout
			};
			Util.setTableColumns(param, this.columnFactory.bind(this), this);
		},

		getValueActions: function (sValue) {
			const strValue = sValue.toString();
			const firstChar = strValue.slice(0, 1);
			const lastChar = strValue.slice(-1);
			const sign = ["+", "-"].includes(firstChar) ? firstChar : null;
			const action = ["%", ","].includes(lastChar) ? lastChar : null;
			let value = strValue;
			if (sign !== null) {
				value = value.slice(1);  // Remove the first character if sign exists
			}
			if (action !== null) {
				value = value.slice(0, -1);  // Remove the last character if action exists
			}
			return { value, sign, action };
		},

		columnFactory: function (sId, sHide, oContext, sColId) {
			const sName = oContext.name;
			const sType = oContext.type;
			const sLabel = oContext["sap:label"];
			const bVisible = oContext["sap:visible"] !== "false" && !sHide;
			const iLen = oContext.maxLength ? parseInt(oContext.maxLength, 10) : 10;
			let sColumnWidth;

			switch (sType) {
				case "Edm.String":
					if (sName === "Description") { sColumnWidth = "20rem"; }
					else if (iLen >= 15) {
						sColumnWidth = "11rem";
					} else if (iLen >= 7) {
						sColumnWidth = "9rem";
					} else if (iLen >= 6) {
						sColumnWidth = "5rem";
					} else {
						sColumnWidth = "3rem";
					}
					break;
				case "Edm.Boolean":
					sColumnWidth = "3em";
					break;
				default:
					sColumnWidth = "7em";
					break;
			}

			const isTextOnlyField = !!(sName === "FcastComments" || sName === "Slstar" || sName === "Skostl");

			const triggerHyperLink = function (sControl, oEvent, sColName) {
				let selRow = {};
				let UrlParam, UrlString;

				switch (sControl) {

					case "po":

						selRow = oEvent.getSource().getParent().getBindingContext().getObject();
						oEvent.getSource().getModel("mainModel").callFunction(
							"/getCommitments", {
							urlParameters: {
								Ebeln: selRow.Ebeln,
								Ebelp: selRow.Ebelp
							},
							success: function (oData) {
								const commitments = oData.getCommitments;
								if (commitments) {
									UrlParam = [commitments.refbt, commitments.refbn, commitments.gjahr, commitments.rfpos, "forecast"].toString();
									UrlString = Util.getHostUrl() + UrlParam + ";L_CTRL-LOW=" + sControl;
									window.open(UrlString, "_blank");
								}
							}
						});
						break;
					case "forecast":
						const oTableContext = oEvent.getSource().getParent().getBindingContext().getObject();
						const uniqKey = [oTableContext.Objnr, oTableContext.Kstar, sColName, "forecast"].toString();

						oEvent.getSource().getModel("mainModel").callFunction(
							"/backendfunction", {
							method: "GET",
							urlParameters: {
								Action: "DRILDOWN",
								Name: "DRILDOWN",
								Value: uniqKey
							},
							success: function (oData, response) {
								if (oData.results[0].Value) {
									UrlString = Util.getHostUrl() + uniqKey + ";L_CTRL-LOW=" + sControl;
									window.open(UrlString, "_blank");
								}
							},
							error: function (oError) { }
						});

						break;
				}
			};

			const changeVal = event => {
				const sBindInfoParam = event.getId() === "change" ? "value" : "selected";
				const sPath = event.getSource().getBindingInfo(sBindInfoParam).binding.getContext().getPath();
				const row = this.byId("idTableForecast").getModel().getProperty(sPath);
				const fieldChanged = event.getSource().getBindingInfo(sBindInfoParam).binding.getPath();
				const eventValue = event.getParameter(sBindInfoParam);
				let validValue;

				if (sBindInfoParam === "value") {
					if (!isTextOnlyField) {
						const valueParameters = this.getValueActions(this._liveValue);
						const inputValue = Util.valueToNumber(valueParameters.value);
						if (inputValue === null) {
							event.getSource().setValue(0);
							return;
						}
						const value = Math.abs(valueParameters.action === "%" ? Number(inputValue) * 100 : Number(inputValue));
						validValue = `${valueParameters.sign || ""}${value.toString()}${valueParameters.action ? "," : ""}`;
					} else {
						validValue = eventValue || event.getParameter("newValue");
					}
				} else {
					validValue = eventValue;
				}

				const oUrlParameters = Util.initFcastChgParam();
				oUrlParameters.Objnr = row.Objnr;
				oUrlParameters.Kstar = row.Kstar;
				oUrlParameters.Action = "CHANGE";
				oUrlParameters.ActionValue = validValue;
				oUrlParameters.ActionField = fieldChanged;
				oUrlParameters.Key = row.Objnr.padStart(22, " ") + row.Kstar.padStart(10, " ") + row.Acpos.padStart(14, " ") + row.ResName.padStart(15, " ");

				Util.setFcastChgParam(oUrlParameters);

				const oModel = this.getOwnerComponent().getModel("mainModel");
				oModel.callFunction(
					"/actionForecast", {
					method: "GET",
					urlParameters: oUrlParameters,
					success: function (oData, response) {
						this.fillTable();
						this._successOnSubmitChanges(this);
					}.bind(this),
					error: function (oError) { }
				});

			};

			const EDITABLE_FIELDS = ["EstCtc", "EstRate", "EstEac", "EstQac", "EstRate", "EstQtc", "FcastComments", "Accrual", "Skostl", "Slstar"];
			const HYPERLINK_FIELDS = ["CostActualMe", "CostActualTd", "CostActual", "CommitmentsMe", "CommitmentsTd", "Commitments"];
			const SUGGESTION_FIELDS = {
				Slstar: "/lstar",
				Skostl: "/kostl",
			};

			const isEditable = EDITABLE_FIELDS.includes(sName);
			const isForecastTable = sColId.includes("idTableForecast");
			const isHyperlink = HYPERLINK_FIELDS.includes(sName);
			const isShowSuggestion = ["Slstar", "Skostl"].includes(sName);

			const getSuggestionItems = isShowSuggestion ? {
				path: SUGGESTION_FIELDS[sName],
				templateShareable: true,
				template: new sap.ui.core.ListItem({
					text: "{text}",
					key: "{text}",
					additionalText: "{additionalText}"
				})
			} : null;

			const liveChangeVal = event => {
				this._liveValue = event.getParameter("value");
			};

			const commentInputTextField = new Input({
				value: {
					path: sName,
					type: isTextOnlyField ? new sap.ui.model.type.String() : Util.floatType(2) //oNumberFormat
				},
				width: "100%",
				textAlign: sap.ui.core.TextAlign.Left,
				showValueHelp: true,
				showValueHelpIcon: true,
				valueHelpRequest: function (oEvent) {
					this.onCommentDialog(oEvent);
				}.bind(this),
				editable: false,
			})
				.addStyleClass("txtOnly")
				.addStyleClass("dblClick");

			const inputTextField = new Input({
				value: {
					path: sName,
					type: isTextOnlyField ? new sap.ui.model.type.String() : Util.floatType(2) //oNumberFormat
				},
				inputColorMode: {
					normal: "#f7f7f7",
					edit: "#ffffff",
					fixed: "aliceblue"
				},
				width: "100%",
				textAlign: isTextOnlyField ? sap.ui.core.TextAlign.Left : sap.ui.core.TextAlign.Right,
				showValueHelp: sName === "FcastComments",
				showValueHelpIcon: sName === "FcastComments",
				valueHelpRequest: (oEvent) => {
					this.onCommentDialog(oEvent);
				},
				editable: {
					parts: [{
						path: "header>/ctrl/edit",
					}, {
						path: "Katyp"
					}, {
						path: "PlanAllowed"
					}, {
						path: "RcAllocExists"
					}, {
						path: "StatusBansFcast"
					}],
					formatter: (sEdit, sKatyp, sPlanAllowed, allocationExists, StatusBansFcast) => {
						if (StatusBansFcast) { return false; }
						switch (sName) {
							case "Slstar":
							case "Skostl":
								if (sKatyp === "43" && sEdit && sPlanAllowed) { return true; }
								break;
							default:
								if (sEdit && sKatyp !== "41" && sPlanAllowed && !allocationExists) { return true; }
						}
						return false;
					}
				},
				showSuggestion: !!isShowSuggestion,
				suggestionItems: isShowSuggestion ? getSuggestionItems : [],
				visible: {
					path: "_sumRow",
					formatter: function (v) {
						return !v;
					}

				},
				liveChange: liveChangeVal,
				change: changeVal
			})
				.addStyleClass(isTextOnlyField ? "txtOnly" : "")
				.addStyleClass(sName === "FcastComments" ? "dblClick" : "noDblClick");

			const linkFldFcastPosid = new sap.m.Link({
				text: {
					path: sName,
					type: new sap.ui.model.type.String()
				},
				emphasized: true,
				press: function (oEvent) {
					const cellValue = oEvent.getSource().getText();
					Util.navigateTreeByPosid(cellValue);

				}
			}).addStyleClass("hyperLinkColor novLnkMargin");

			const linkFldFcast = new sap.m.Link({
				text: {
					path: sName,
					type: sName === "Posid" ? new sap.ui.model.type.String() : Util.floatType(2) //oNumberFormat
				},
				enabled: {
					path: "Posid",
					formatter: function (v) {
						return !v;
					}
				},
				emphasized: sName === "Posid",
				press: function (oEvent) {
					triggerHyperLink("forecast", oEvent, sName);
				}
			}).addStyleClass("hyperLinkColor novLnkMargin");

			const linkFldNotFcast = new sap.m.Link({
				text: {
					path: sName
				},
				emphasized: false,
				press: function (oEvent) {
					triggerHyperLink("po", oEvent, sName);
				}
			}).addStyleClass("hyperLinkColor novLnkMargin");

			const expIndIcon = new sap.ui.core.Icon({
				src: "{ExpectionIcon}",
				// eslint-disable-next-line max-len
				color: "{=${ExceptionIndicator} === 'Success' ? 'Positive' : ( ${ExceptionIndicator} === 'Error' ? 'Negative' : ( ${ExceptionIndicator} === 'Error' ? 'Negative' : ( ${ExceptionIndicator} === 'Warning' ? 'Critical' : 'Default' )))}",
				width: "15px",
				visible: true
			});

			const detailsIcon = new sap.ui.core.Icon({
				src: "{=${IconDetails}?'sap-icon://detail-view':null}",
				width: "15px",
				visible: true
			}).attachPress((event) => {

				const selRow = event.getSource().getParent().getBindingContext().getObject();
				sap.ui.getCore().getEventBus().publish("Forecast", "PurchaseOrderSelect", selRow);

				const oModel = this.getOwnerComponent().getModel("mainModel");
				oModel.callFunction(
					"/actionPO", {
					method: "GET",
					urlParameters: {
						Action: "SET_HDR",
						Value: JSON.stringify({
							Lifnr: selRow.Lifnr,
							Ebeln: selRow.Ebeln,
							Ebelp: selRow.Ebelp
						})
					},
					success: () => {
						const oNavTabBar = Util.getIconTabBar();
						oNavTabBar?.setSelectedKey("TAB_PO_DETAILS");
						oNavTabBar?.fireSelect();
					}
				});
			});

			const textFld = new sap.m.Text({
				text: {
					path: sName,
					type: sType.indexOf("Decimal") >= 0 ? Util.floatType(2) : new sap.ui.model.type.String()
				},
				wrapping: false
			})
				.addStyleClass(sName === "FcastComments" ? "dblClick" : "noDblClick")
				.addStyleClass("novTxtLeftMargin");

			const chkBox = new sap.m.CheckBox({
				selected: {
					path: sName
				},
				visible: {
					path: "Posid",
					formatter: function (v) {
						return !v;
					}
				},
				select: changeVal,
				editable: {
					path: "header>/ctrl/edit"
				}
			}).addStyleClass("sapUiSizeCompact chkBoxCenter");

			let hAlign;
			if (sName === "ExceptionIndicator" || sName === "CtcNegative" || sName === "Zeroed" || sName === "IconDetails") {
				hAlign = "Center";
			} else if (sType?.includes("Decimal")) {
				hAlign = "End";
			} else {
				hAlign = "Begin";
			}

			let template;
			if (isEditable && isForecastTable) {
				template = inputTextField;
			} else if (isForecastTable && (sName === "CtcNegative" || sName === "Zeroed")) {
				template = chkBox;
			} else if ((sName === "Posid" || sName === "ActName")) {
				template = linkFldFcastPosid;
			} else if (isHyperlink && isForecastTable) {
				template = linkFldFcast;
			} else if ((sName === "Ebeln" || sName === "Ebelp") && !isForecastTable) {
				template = linkFldNotFcast;
			} else if (sName === "ExceptionIndicator") {
				template = expIndIcon;
			} else if (sName === "IconDetails") {
				template = detailsIcon;
			} else if (sName === "FcastComments") {
				template = commentInputTextField;
			} else {
				template = textFld;
			}

			return new sap.ui.table.Column(sColId, {
				visible: bVisible,
				grouped: false,
				sorted: false,
				sortProperty: false,
				filterProperty: false,
				showFilterMenuEntry: false,
				showSortMenuEntry: false,
				width: sColumnWidth,
				autoResizable: true,
				label: new sap.m.Label({
					text: sLabel
				}),
				template,
				// template: isEditable && isForecastTable ? inputTextField : isForecastTable && (sName === "CtcNegative" || sName === "Zeroed") ? chkBox :
				// 	(sName === "Posid" || sName === "ActName") ? linkFldFcastPosid : isHyperlink && isForecastTable ?
				// 		linkFldFcast :
				// 		(sName === "Ebeln" || sName === "Ebelp") && !isForecastTable ? linkFldNotFcast : sName === "ExceptionIndicator" ?
				// 			expIndIcon : sName === "IconDetails" ? detailsIcon : sName === "FcastComments" ? commentInputTextField : textFld,

				hAlign,
			});

		}

	});

});