sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/utils/constParam",
	"sap/ui/model/Filter",
	"com/noveco/pmwb/custom/Input",
], function (Controller, Util, constParam, Filter, Input) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.Milestone", {

		onInit: function () {
			sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);
			sap.ui.getCore().getEventBus().subscribe("settings", "Init", this.layoutInit, this);

			const oView = this.getView();
			this._oDataModel = this.getOwnerComponent().getModel("mainModel");
			this._uiModel = this.uiModel();
			this._oModel = new sap.ui.model.json.JSONModel();

			oView.setModel(this._oModel);
			oView.setModel(this.uiModel(), "header");

			this.byId("idTableMilestone").bindRows({
				path: "/rows"
			});

		},
		onExit: function () {

			sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this);
			sap.ui.getCore().getEventBus().unsubscribe("settings", "Init", this.layoutInit, this);
		},

		onReset: function () {
			const skipList = ["columns"];
			Util.resetModel(this._oModel, skipList);
		},

		layoutInit: function () {
			this.setTableColumns(Util.getTableColumns("MLST"), "idTableMilestone", "NOVECO.UI5_PMWB_SRV.Milestone", "columns", this.byId(
				"idTableMilestone"));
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

		onTreeRowSelected: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_MILESTONES")) {
				return;
			}
			this.fillTable();
		},

		onIconTabBarSelect: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_MILESTONES")) {
				return;
			}
			Util.setGlobalVar("T1-ACTIVETAB", "TAB_MILESTONES", this._oDataModel);
			this.fillTable();
		},

		fillTable: function () {

			const oFilter = [];
			oFilter.push(new Filter("Pspid", sap.ui.model.FilterOperator.EQ, Util.getProjectId()));

			this._oDataModel.read("/MilestonesSet", {
				filters: oFilter,
				urlParameters: {
					"$expand": "MilestonesCellStyleSet"
				},
				success: oData => {

					// Save received data	
					this._oModel.setProperty("/rows", oData.results);
					Util.setBusyTabPanel(false);

				},
				error: function () { }
			});

		},

		columnFactory: function (sId, sHide, oContext, sColId) {

			const sName = oContext.name;
			const sType = oContext.type;
			const sLabel = oContext["sap:label"];
			const bVisible = oContext["sap:visible"] !== "false" && !sHide;
			let iLen = oContext.maxLength;
			let sColumnWidth;

			iLen = iLen ? parseInt(iLen, 10) : 10;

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

			const oDateFormat = new sap.ui.model.type.Date({
				pattern: "dd-MM-yyyy"
			});

			let type;
			if (sType.indexOf("Decimal") >= 0) {
				type = Util.floatType(0);
			} else if (sType.indexOf("DateTime") >= 0) {
				type = oDateFormat;
			} else {
				type = new sap.ui.model.type.String();
			}

			const textFld = new sap.m.Text({
				text: {
					path: sName,
					type,
				},
				wrapping: false
			}).addStyleClass("novTxtLeftMargin");

			const iconFld = () => {
				if (sName === "MlstCompl" || sName === "MlstOnTime") {
					return new sap.ui.core.Icon({
						src: {
							path: sName,
							formatter: function (v) {
								return constParam.statIcon(v).icon;
							}
						},
						color: {
							path: sName,
							formatter: function (v) {
								return constParam.statIcon(v).color;
							}
						},
						width: "30px",
						visible: true,
						// customData: custData
					});
				}
				return null;
			};

			const editBoolean = {
				parts: [{
					path: "header>/ctrl/edit"
				}, {
					path: "MilestonesCellStyleSet"
				}],
				formatter: function (edit, code) {
					if (!edit) {
						return false;
					}
					const fldRow = code?.results?.find(x => sName.toUpperCase() === x.Fieldname.replaceAll("_", ""));
					return fldRow && fldRow.Style !== "00100000";
				}
			};

			const iconOffset = () => {
				if (sName === "Dltas1") {
					return new sap.m.Switch({
						state: {
							path: sName
						},
						customTextOn: "End",
						customTextOff: "Str",
						enabled: editBoolean
					}).addStyleClass("milestoneOffset");
				}
				return null;
			};

			const textTrimZero = () => {
				if (sName === "LstFertg" || sName === "MlstZaehl") {
					return new sap.m.Text({
						text: {
							path: sName,
							// type: Util.floatType(),
							formatter: function (n) {
								return parseFloat(n).toFixed(0);
							}
						},
						wrapping: false
					}).addStyleClass("novTxtLeftMargin");
				}
				return null;
			};

			const changeVal = oEvent => {
				const sBindInfoParam = oEvent.getId() === "change" ? "value" : "selected";
				const fldName = oEvent.getSource().getBindingInfo(sBindInfoParam).binding.getPath();
				const isDate = fldName === "Tedat" || fldName === "Pdatu" || fldName === "Edatu" || fldName === "LstActdt";

				const value = isDate ? Util.dateToAbap(oEvent.getSource().getProperty("dateValue")) : oEvent.getParameter(sBindInfoParam);
				const key = oEvent.getSource().getBindingContext().getObject().MlstZaehl;

				this._oDataModel.callFunction(
					"/actionMilestone", {
					method: "GET",
					urlParameters: {
						key: key,
						parameters: JSON.stringify({
							fldname: Util.from_camel_to_underscore(fldName),
							value: value
						})
					},
					success: function (oData, response) {
						this.fillTable();
						Util.getProjHdr(this._oDataModel, this._uiModel);
					}.bind(this),
					error: function (oError) { }
				});
			};

			const inputText = () => {
				if (sName === "Delta" || sName === "LstFertg" || sName === "Mlstn") {
					return new Input({
						value: {
							path: sName
						},
						inputColorMode: {
							normal: "#f7f7f7",
							edit: "#ffffff",
							fixed: "aliceblue"
						},
						textAlign: sType.indexOf("Decimal") >= 0 ? sap.ui.core.TextAlign.Right : sap.ui.core.TextAlign.Left,
						editable: editBoolean,
						change: changeVal
					})
						.addStyleClass("txtOnly");
				}
				return null;
			};

			const checkboxProgress = () => {
				if (sName === "KzLstwr" || sName === "Dltas") {
					return new sap.m.CheckBox({
						selected: {
							path: sName
						},
						enabled: editBoolean,
						select: changeVal
					});
				}
				return null;
			};

			const datePicker = () => {
				if (sName === "Tedat" || sName === "Pdatu" || sName === "Edatu" || sName === "LstActdt") {
					return new sap.m.DatePicker({
						value: {
							path: sName,
							type: oDateFormat
						},
						valueFormat: "yyyyMMdd", //"dd-MM-yyyy",
						editable: editBoolean,
						placeholder: " ",
						change: changeVal
					});
				}
				return null;
			};

			let hAlign;
			if (sType?.includes("Decimal") || sName === "LstFertg" || sName === "MlstZaehl") {
				hAlign = sap.ui.core.TextAlign.End;
			} else if (sName === "Dltas" || sName === "KzLstwr") {
				hAlign = sap.ui.core.TextAlign.Center;
			} else {
				hAlign = sap.ui.core.TextAlign.Begin;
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

				template: inputText() || datePicker() || iconFld() || textTrimZero() || iconOffset() || checkboxProgress() || textFld,
				hAlign,
			});

		}

	});

});