sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"sap/ui/model/Filter",
	"com/noveco/pmwb/utils/Util",
	"sap/ui/core/Fragment",
	"sap/ui/core/library",
	"com/noveco/pmwb/utils/constParam",
], function (Controller, Filter, Util, Fragment, coreLibrary, constParam) {
	"use strict";

	let context;
	let sourceController;
	let multRange;

	return Controller.extend("com.noveco.pmwb.controller.OpenProject", {

		onInit: function (oContext) {
			sap.ui.getCore().byId("idOpenFragment--openProjectDialog").addEventDelegate({
				onsapenter: () => {
					if (sap.ui.getCore().byId("idOpenFragment--inputProject").getValue().length > 0 &&
						sap.ui.getCore().byId("idOpenFragment--inputPlanningDate").getValue().length > 0 &&
						!this._inputSubmit) { this.handleBtnPressOpenProject(); }
					else { this._inputSubmit = false; }
				}
			}, this);

			sap.ui.getCore().byId("idOpenFragment--inputProject").attachSubmit(() => {
				this._inputSubmit = true;
				const convertText = sap.ui.getCore().byId("idOpenFragment--inputProject").getValue().toUpperCase();
				sap.ui.getCore().byId("idOpenFragment--inputProject").setValue(convertText);
				this.getWbsScope(convertText);
				this.handleBtnPressOpenProject();
			});

			sap.ui.getCore().byId("idOpenFragment--inputPlanningDate").addEventDelegate({
				onsapenter: () => {
					const oDatePicker = sap.ui.getCore().byId("idOpenFragment--inputPlanningDate");
					if (oDatePicker.getValue().length === 0) {
						this._inputSubmit = true;
						oDatePicker.setValue(Util.dateToAbap(this._selected_row.PlanPeriod));
					} else if (oDatePicker.getValueState === "Error") { this._inputSubmit = true; }
				}
			}, this);

			sap.ui.getCore().byId("idOpenFragment--inputProject").attachSuggestionItemSelected((event) => {
				sap.ui.getCore().byId("idOpenFragment--inputProject").setValue(event.getParameter("selectedRow").getBindingContext().getObject().text);
				this.handleBtnPressOpenProject();
			});

			context = oContext;
			sourceController = oContext.oOpenPrjCtrl;
		},

		getById: function (sId) {
			return sap.ui.getCore().byId("idOpenFragment--" + sId);
		},

		handleBtnPressOpenProject: function () {

			if (sap.ui.getCore().byId("idOpenFragment--inputPlanningDate").getValueState() === "Error") {
				Util.showMsg("Invalid Date", "Error");
				return;
			}
			const oTable = sourceController.getById("idProjectListTable");
			const pspRange = [];

			if (oTable.getSelectedIndices().length > 0) {
				// 	// multiSelect
				const selIdx = oTable.getSelectedIndices();

				selIdx.forEach(function (index) {
					pspRange.push({ pspid: oTable.getContextByIndex(index).getObject("ProjPosid") });
				});

				const isEmptyDate = sourceController.getById("inputPlanningDate").getValue().length === 0;
				sourceController.setOpenFields(oTable.getContextByIndex(selIdx[0]).getObject());

				if (multRange !== selIdx.toString() || isEmptyDate) {
					const msg = Util.resText("T15");
					Util.showMsg(msg, "Information");
					multRange = selIdx.toString();
					return;
				}
				multRange = null;
			} else {
				// 	// single select from input boxes
				if (sourceController.getById("inputProject").getValue() === "" || !sourceController.getById("inputProject").getValue()) {
					const msg = context.getOwnerComponent().getModel("i18n").getResourceBundle().getText("plsEnterProject");
					Util.showMsg(msg);
					return;
				}
			}
			const pspId = sourceController.getById("inputProject").getValue();
			if (!pspId || pspId.length === 0) { return; }
			const posId = sourceController.getById("inputWBS").getValue() || "";

			const urlParam = {
				PspidRange: pspRange.length > 0 ? JSON.stringify(pspRange) : "",
				PosidRange: "",
				Pspid: pspId,
				PspidTo: "",
				Posid: posId,
				PosidTo: context.f4Model().getProperty("/toRange") ? context.f4Model().getProperty("/toRange") : "",
				PlanPeriod: sourceController.getById("inputPlanningDate").getValue() ? sourceController.getById("inputPlanningDate").getValue() : "",
				Vernr: sourceController.getById("inputPersResp").getValue() ? sourceController.getById("inputPersResp").getValue() : ""
			};
			const oModel = context.getOwnerComponent().getModel("mainModel");
			oModel.callFunction(
				"/openDialog", {
				method: "GET",
				urlParameters: urlParam,
				success: oData => {
					const resValue0 = oData.messageText;
					const resValue = oData.Value;
					const resType = oData.messageType;
					const resName = oData.Name;

					const ValueState = coreLibrary.ValueState;

					if (resType === "dlg") {

						const cancelButton = new sap.m.Button({
							text: "Cancel",
							press: function () {
								dialog.close();
							}
						});

						let actionButtons = [cancelButton];
						let sTitle = "";
						if (sap.ui.getCore().byId("idPlnPeriodDialog")) {
							let destroyDialog = sap.ui.getCore().byId("idPlnPeriodDialog");
							destroyDialog.destroy();
							destroyDialog = null;
						}
						switch (resName) {
							case "rollback":
								sTitle = context.getOwnerComponent().getModel("i18n").getResourceBundle().getText("P15"); // Display Project History?
								const rollbackButton = new sap.m.Button({
									text: context.getOwnerComponent().getModel("i18n").getResourceBundle().getText("P26"), //RollBack
									press: () => {
										Promise.all([
											sourceController.setVariablesAsync("GV_ROLL_BACK_DATE", urlParam.PlanPeriod),
											sourceController.setVariablesAsync("GV_ROLL_BACK", "X", function () {
												sourceController.openProject(urlParam.Pspid);
											})
										]).then(function (actionList) {
											actionList.forEach(function (action) {
												if (action) { action(); }
											});
										});
										dialog.close();
									}
								}),
									historyButton = new sap.m.Button({
										text: context.getOwnerComponent().getModel("i18n").getResourceBundle().getText("P20"), //History
										press: function () {
											oModel.callFunction(
												"/backendfunction", {
												method: "GET",
												urlParameters: {
													Action: "SET_GLOBAL_VAR",
													Name: "GV_HISTORY_DISPLAY",
													Value: "X"
												},
												success: () => {
													sourceController.openProject(urlParam.Pspid);
												}
											});

											dialog.close();
										}
									});
								actionButtons = [rollbackButton, historyButton, cancelButton];
								break;
							case "early_period":
								sTitle = context.getOwnerComponent().getModel("i18n").getResourceBundle().getText("P24"); //'Roll-Back earlier then Forecasting Start';
								const backButton = new sap.m.Button({
									text: "Back",
									press: function () {
										dialog.close();
									}
								});
								actionButtons = [backButton, cancelButton];
								break;
							default:
								return;
						}
						let dialog = new sap.m.Dialog("idPlnPeriodDialog", {
							title: sTitle,
							type: "Message",
							resizable: false,
							state: ValueState.Information,
							content: new sap.m.Text({
								text: resValue0.length === 0 ? resValue : resValue0 + "\n" + resValue
							}),
							buttons: actionButtons,
							afterClose: function () {
								console.log("after close");
								dialog.destroy();
								dialog = null;
							}
						});

						dialog.open();
						if (context._oPopover) {
							context._oPopover.close();
							context._oPopover.destroy();
							context._oPopover = null;
						}
						return;
					} else if (resType === "err") {
						return;
					}

					if (!urlParam.PlanPeriod || resName === "plan_period") {
						const msg = context.getOwnerComponent().getModel("i18n").getResourceBundle().getText("chkPlaningPeriod");
						console.info("showMessageCheckPeriod");
						Util.showMsg(msg);

						sourceController.getById("inputPlanningDate").setValue(resValue);

					} else {
						// set open new project
						sourceController.openProject(urlParam.Pspid);
					}

				},
				error: function (oError) { }
			});

		},

		openProject: function (projectId) {
			Util.setProjectId(projectId);
			Util.saveTreeIndex(-1);
			context.loadProjectData(projectId);
			Util.hideMessage();
		},

		setVariablesAsync: function (varName, varValue, callFunction) {
			const oModel = context.getOwnerComponent().getModel("mainModel");
			return new Promise(
				function (resolve, reject) {
					oModel.callFunction(
						"/backendfunction", {
						method: "GET",
						urlParameters: {
							Action: "SET_GLOBAL_VAR",
							Name: varName,
							Value: varValue
						},
						success: (oData) => {
							resolve(callFunction); //action call
						}
					});
				});
		},

		handleBtnPressMultiSelect: function (event) {
			const oModel = context.getOwnerComponent().getModel("mainModel");
			oModel.read("/ProjSelTreeSet", {
				success: function (oData) {

					// Build tree
					const treeData = Util.buildTree(oData.results, "Id", "Parent", "000000");
					this._treeModel.setProperty("/selProjRows", treeData);

					function processSelection(selectedRows) {

						const urlParameters = {
							PspidRange: JSON.stringify(selectedRows),
							PosidRange: "",
							Pspid: "",
							PspidTo: "",
							Posid: "",
							PosidTo: "",
							PlanPeriod: "",
							Vernr: ""
						};
						oModel.callFunction(
							"/openDialog", {
							method: "GET",
							urlParameters,
							success: function ({ messageType, Value }) {
								if (messageType === "err") {
									return;
								}
								Util.setProjectId(Value);
								sourceController.openProject(Value);
							},
						});
					}

					const dialog = new sap.m.Dialog({
						id: "idProjSelectDialog",
						title: context.getOwnerComponent().getModel("i18n").getResourceBundle().getText("labelSelectProject"), //'Project Select',
						type: "Standard",
						resizable: false,
						stretch: true,
						content: new sap.ui.xmlfragment(context.getView().getId(), "com.noveco.pmwb.view.f.projSelect", context),

						buttons: [
							new sap.m.Button({
								text: "Change Selection",
								icon: "sap-icon://kpi-managing-my-area",
								press: function () {
									this.onTest();
								}.bind(context)
							}).addStyleClass("sapUiSizeCompact"),

							new sap.m.Button({
								text: "Adopt All",
								type: sap.m.ButtonType.Accept,
								icon: "sap-icon://multiselect-all",
								press: function () {

									const sRows = context._treeModel.oData.selProjRows.nodes.reduce(function (acc, node, index) {
										acc.push({
											pspid: context._treeModel.oData.selProjRows.nodes[index].Identification,
											posid: Util.getChildren(context._treeModel.oData.selProjRows, "/selProjRows/nodes/" + index + "/nodes").reduce(function (a, r) {
												if (r.Type === "PR") { a.push(r.Identification); }
												return a;
											}, [])
										});
										return acc;
									}, []);
									if (sRows.length === 0) { return; }
									processSelection.bind(context)(sRows);
									dialog.close();

								}
							}).addStyleClass("sapUiSizeCompact"),
							new sap.m.Button({
								text: "Adopt Selected",
								type: sap.m.ButtonType.Accept,
								icon: "sap-icon://multi-select",
								press: function () {
									const sRows = context.byId("idSelProjTree").getSelectedIndices().reduce(function (acc, idx) {
										const node = context.byId("idSelProjTree").getContextByIndex(idx).getObject();
										const pspPath = context.byId("idSelProjTree").getContextByIndex(idx).getPath()
											.split("/").slice(0, 4).join("/");

										if (node.Type === "PD") {
											acc.push({ pspid: node.Identification, posid: [] });
										} else {
											const rootId = context._treeModel.getProperty(pspPath).Identification;
											const selection = acc.find(x => x.pspid && x.pspid === rootId);
											if (selection) { selection.posid = selection.posid ? selection.posid.concat(node.Identification) : [node.Identification]; }
											else { acc.push({ pspid: rootId, posid: [node.Identification] }); }
										}
										return acc;
									}, []);
									if (sRows.length === 0) { return; }
									processSelection.bind(context)(sRows);
									dialog.close();
								}
							}).addStyleClass("sapUiSizeCompact"),
							new sap.m.Button({
								text: "Cancel",
								type: sap.m.ButtonType.Reject,
								icon: "sap-icon://sys-cancel",
								press: function () {
									dialog.close();
								}
							}).addStyleClass("sapUiSizeCompact")

						],

						afterClose: function () {
							dialog.destroy();
						}
					});
					dialog.open();

					dialog.setModel(context.treeModel());

					const sTableId = context.getView().getId() + "--idSelProjTree";

					const oTable = context.byId(sTableId);
					oTable.bindRows({
						path: "/selProjRows",
						parameters: {
							arrayNames: ["nodes"]
						}
					});

					const oFilter = [];
					oFilter.push(new Filter("TableName", sap.ui.model.FilterOperator.EQ, "ALV1"));

					oModel.read("/ColumnSet", {
						filters: oFilter,
						success: function (data) {
							this.treeModel().setProperty("/projSelectColumns", data);

							this.setTableColumns(data.results, sTableId, "NOVECO.UI5_PMWB_SRV.ProjSelTree", "selProjColumns", oTable, false);
						}.bind(this),
						error: function () { }
					});

				}.bind(context)
			});

		},

		handleBtnPressSelectCancel: function () {
			context._oPopover.close();
			context._oPopover.destroy();
			context._oPopover = null;
			Util.hideMessage();
		},

		handleSuggest: function (oEvent) {
			const type = oEvent.getSource().data().f4help;
			const value = oEvent.getParameter("suggestValue");
			const list = [];
			let data;

			switch (type) {
				case "projHelp":
					sourceController.setInputs(false);
					const JSONParameters = JSON.stringify({
						Pspid: value.toUpperCase() + "*",
						Post1: value.toUpperCase() + "*"
					});
					this.mainModel().callFunction(
						"/actionF4Lookup", {
						method: "GET",
						urlParameters: {
							action: "projHelp",
							JSONParameters,
						},
						success: (oData) => {
							const projData = JSON.parse(oData.actionF4Lookup.jsonString1);
							const projList = projData.map(row => ({
								text: row.pspid,
								key: row.pspidint,
								Post1: row.post1,
								Verna: row.verna,
								Vernr: row.vernr,
								Pspnr: row.pspnr
							}));
							this._f4Model.setProperty("/helpRows", projList);
						}
					});
					break;

				case "wbsHelp":
					data = context._f4Model.oData.wbs_list || [];
					for (const row of data) {
						if (row.Post1.toUpperCase().match(new RegExp("^" + value.toUpperCase())) ||
							row.Posid.toUpperCase().match(new RegExp("^" + value.toUpperCase()))) {
							list.push({
								text: row.Posid,
								key: row.PosIdInt,
								Post1: row.Post1,
								Pspid: row.Pspid
							});
						}
						if (list.length >= 100) { break; }
					}
					this._f4Model.setProperty("/helpRows", list);
					break;

				case "perHelp":
					data = context._f4Model.oData.person_list || [];
					for (const row of data) {
						if (row.vernr?.toUpperCase().match(new RegExp("^" + value.toUpperCase())) ||
							row.verna?.toUpperCase().match(new RegExp("^" + value.toUpperCase()))) {
							list.push({
								Vernr: row.vernr,
								key: row.vernr,
								Verna: row.verna
							});
						}
						if (list.length >= 100) { break; }
					}
					const uniqueUsersMap = new Map();
					list.forEach(user => {
						if (!uniqueUsersMap.has(user.key)) {
							uniqueUsersMap.set(user.key, user);
						}
					});
					this._f4Model.setProperty("/helpRows", Array.from(uniqueUsersMap.values()));
					break;
			}
			oEvent.getSource().setFilterSuggests(false);
		},

		handleInputSuggestionItemSelectedProject: function (event) {

			if (event.getParameter("selectedRow")) {
				sourceController.getWbsScope(event.getParameter("selectedRow").getBindingContext().getObject().text);
			} else {
				sourceController.setInputs(false);
			}
		},

		getWbsScope: function (Pspid) {
			const oModel = context.getOwnerComponent().getModel("mainModel");

			if (context._blockWBSRequest) { return; }
			context._blockWBSRequest = true;

			const oFilter = [];
			if (Pspid) { oFilter.push(new Filter("Pspid", sap.ui.model.FilterOperator.EQ, Pspid)); }

			oModel.read("/WBSListSearchSet", {
				filters: oFilter,
				success: function ({ results }) {
					context._blockWBSRequest = false;
					context.f4Model().setProperty("/wbs_list", results);
					const person_list = results
						.filter(x => x.Vernr !== "00000000" && x.Vernr.length > 0)
						.map(x => ({ vernr: x.Vernr, verna: x.Verna }));
					context.f4Model().setProperty("/person_list", person_list);

					sourceController.setInputs(true);
				},
				error: function () { }
			});

		},

		selectScreen: function (a, b, c) {
			sap.ui.getCore().getEventBus().unsubscribe("selectScreen", "data", this.oOpenPrjCtrl.selectScreen, this);
			Fragment.byId("selectScreen", "appContainer").getComponentInstance().oContainer.getParent().close();
			this.oOpenPrjCtrl.setInputFromSelectScreen("inputProject", c.Pspid);
		},

		handleInputValueHelpRequestProj: function (oEvent) {

			sap.ui.getCore().createComponent({
				name: "com.noveco.ProjectSelectScreen",
				url: "/sap/bc/ui5_ui5/noveco/projectselsrc",
				async: true,
				componentData: {
					startupParameters: {
						loadForm: "projectHelp"
					},
				},
				manifest: true
			}).then(function (oComp) {
				if (!this._selectionScreenDialog) {
					this._selectionScreenDialog = new sap.m.Dialog("idSSDialog", {
						contentHeight: "485px",
						contentWidth: "900px",
						title: this.get18nText("labelSelectProject"),
						type: "Standard",
						resizable: false,
						draggable: true,
						stretch: false,
						content: new sap.ui.xmlfragment("selectScreen", "com.noveco.pmwb.view.f.selectionScreen", this),
						endButton: new sap.m.Button({
							text: this.get18nText("labelCancel"),
							type: "Reject",
							press: function () {
								this._selectionScreenDialog.close();
							}.bind(this)
						}),
						afterClose: function () {
							this._selectionScreenDialog.destroy();
							this._selectionScreenDialog = null;
						}.bind(this)
					});
				}
				sap.ui.getCore().getEventBus().subscribe("selectScreen", "data", this.oOpenPrjCtrl.selectScreen, this);
				this._selectionScreenDialog.open();
				Fragment.byId("selectScreen", "appContainer").setComponent(oComp);
			}.bind(this)).catch(function (oError) {
				jQuery.sap.log.error(oError);
			});

		},

		handleTglRecent: function (oEvent) {
			let sValue;
			if (oEvent.getParameter("id").indexOf("idFavorite") < 0) {
				sourceController.getById("idRecent").setPressed(true);
				sourceController.getById("idFavorite").setPressed(false);
				sValue = "2";
			} else {
				sourceController.getById("idRecent").setPressed(false);
				sourceController.getById("idFavorite").setPressed(true);
				sValue = "1";
			}
			const oFilter = [];
			oFilter.push(new Filter("Type", sap.ui.model.FilterOperator.EQ, sValue));
			sourceController.getById("idProjectListTable").getBinding("rows").filter(oFilter);
		},

		handleBtnPressDel: function () {
			sourceController.userCommandFavorites("PROJ_DEL_FAV");
		},

		handleBtnPressAddFav: function () {
			sourceController.userCommandFavorites("PROJ_ADD_FAV");
		},

		setInputs: function (status) {
			if (!status) {
				sourceController.getById("inputWBS").setValue(null);
				sourceController.getById("inputPersResp").setValue(null);
				sourceController.getById("inputPlanningDate").setValue(null);
			}
			sourceController.getById("inputWBS").setEnabled(status);
			sourceController.getById("inputPersResp").setEnabled(status && !!context._f4Model.oData.person_list?.length);
			sourceController.getById("inputPlanningDate").setEnabled(status);
		},

		setInputFromSelectScreen: function (id, value) {
			if (id === "inputProject") {
				sourceController.getById("inputProject").setValue(value);
				sourceController.getById("inputPlanningDate").setValue(null);
				sourceController.getWbsScope(value);
				sourceController.handleBtnPressOpenProject();
			}
		},

		userCommandFavorites: function (sAction) {

			const oTable = sourceController.getById("idProjectListTable");
			const selIdx = oTable.getSelectedIndices();
			const selRows = [];

			selIdx.forEach(function (index) {
				selRows.push(oTable.getContextByIndex(index).getObject().Id);
			});

			context.getOwnerComponent().getModel("mainModel").callFunction(
				"/backendfunction", {
				method: "GET",
				urlParameters: {
					Action: "USER_COMMANDS",
					Name: sAction,
					Value: selRows
				},
				success: function () {
					const oModel = context.getOwnerComponent().getModel("mainModel");
					oModel.read("/ProjectSet", {
						success: function (oData) {
							context.f4Model().setProperty("/project_pick", oData.results);
						},
					});

				}
			});
			oTable.clearSelection();
		},

		handleLinkPress: function (event) {
			sourceController.getById("idProjectListTable").clearSelection();
			const selRow = event.getSource().getBindingContext().getObject();

			sourceController._selected_row = selRow;

			sourceController.setOpenFields(selRow);
			sap.ui.getCore().byId("idOpenFragment--inputPlanningDate").setValueState("None");

			const msg = context.getOwnerComponent().getModel("i18n").getResourceBundle().getText("chkPlaningPeriod");
			Util.showMsg(msg, "Information");

			sourceController.getWbsScope(selRow.ProjPosid);

		},

		getHistoryListIcon: function (iconCode) {
			return constParam.treeIcon(iconCode);
		},

		setOpenFields: function (oSelRow) {
			sourceController.getById("inputProject").setValue(oSelRow.ProjPosid);
			sourceController.getById("inputWBS").setValue(oSelRow.WbsPosid);
			sourceController.getById("inputPlanningDate").setValue(Util.formatDate(oSelRow.PlanPeriod));
			sourceController.getById("inputPersResp").setValue(oSelRow.Verna);
			sourceController.setInputs(true);
		},

		periodCheckMessage: function (oSelected) {
			if (sourceController.getById("inputPlanningDate").getValue().length === 0) {

				sourceController.getById("inputProject").setValue(oSelected.ProjPosid);
				sourceController.getById("inputWBS").setValue(oSelected.WbsPosid);
				sourceController.getById("inputPlanningDate").setValue(Util.formatDate(oSelected.PlanPeriod));
				sourceController.getById("inputPersResp").setValue(oSelected.Verna);

				const msg = context.getOwnerComponent().getModel("i18n").getResourceBundle().getText("chkPlaningPeriod");
				Util.showMsg(msg, "Information");

				return true;
			}
			return false;

		},

	});
});