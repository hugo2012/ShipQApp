sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"com/noveco/pmwb/utils/serverMessages",
	"com/noveco/pmwb/utils/Util",
	"sap/ui/core/Fragment",
	"com/noveco/pmwb/utils/constParam",
	"com/noveco/pmwb/utils/exportFile",
], function (Controller, srvMessages, Util, Fragment, constParam, exportFile) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.baseController", {

		oRouter: function () {
			return this.getOwnerComponent().getRouter();
		},

		mainModel: function () {
			return this.getOwnerComponent().getModel("mainModel");
		},

		uiModel: function () {
			return this.getOwnerComponent().getModel("headerModel");
		},

		treeModel: function () {
			return this.getOwnerComponent().getModel("wbModel");
		},

		f4Model: function () {
			return this.getOwnerComponent().getModel("f4Model");
		},

		get18nText: function (text) {
			return this.getOwnerComponent().getModel("i18n").getResourceBundle().getText(text);
		},

		onExit: function () {
			clearInterval(this._ping);
		},

		setBackEndPing: function () {

			const workerFactory = function (funcObj) {
				const blobURL = URL.createObjectURL(new Blob(["(", funcObj.toString(), ")()"], {
					type: "application/javascript"
				})),
					worker = new Worker(blobURL);
				// Won't be needing this anymore
				URL.revokeObjectURL(blobURL);
				return worker;
			};

			const worker = workerFactory(function () {

				function timedCount() {
					postMessage("ping");
					setTimeout(timedCount, 10000);
				}
				timedCount();
			});

			worker.onmessage = (oEvent) => {

				this.mainModel().callFunction(
					"/backendfunction", {
					method: "GET",
					urlParameters: {
						Action: "CONNECTION",
						Name: "CONNECTION",
						Value: "X"
					},
					success: (oData, response) => {
						// Testing connection
						const sConnected = this.uiModel().getProperty("/ctrl/connected");

						if (oData.results[0].Value === "X") {
							if (!sConnected) {
								console.log("Status connected");
								this.uiModel().setProperty("/ctrl/connected", true);

								if (!this.byId("idConnect")) { return; }
								this.byId("idConnect").setColor("#00b98f");
								this.byId("idConnect").setSrc("sap-icon://connected");
							}
						} else if (sConnected) {
							// crash unlock panels 
							console.log("Status disconnected");
							Util.setBusyTreePanel(false);
							Util.setBusyTabPanel(false);

							this.uiModel().setProperty("/ctrl/connected", false);
							sap.ui.getCore().getEventBus().publish("project", "reset", this);
							sap.ui.getCore().getEventBus().publish("main", "updateHeader", this);
						}
					},
					error: function (oError) { }
				});

			};

			worker.postMessage("start");
		},

		datePickerValidate: function (oEvent, setTodayDate = false) {
			const oDatePicker = oEvent.getSource();
			const bValid = oEvent.getParameter("valid");
			if (!bValid) {
				if (setTodayDate) {
					oDatePicker.setValue(Util.dateToAbap(new Date()));
					Util.showMsg("Invalid Date", "Error");
				}
				oDatePicker.setValueState("Error");
			} else {
				oDatePicker.setValueState("None");
				oDatePicker.setValueStateText(null);
			}
			return bValid;
		},

		formatConfigDate: function (sDate) {
			const dateFormatSystem = sap.ui.core.format.DateFormat.getDateInstance({
				pattern: Util.getDateFormat()
			});
			return sDate ? dateFormatSystem.format(sDate) : null;
		},

		exportTable: function (c, d, e) {
			const oTable = this.byId(e.tableId) || sap.ui.getCore().byId(e.tableId);
			if (oTable) { exportFile.exportTable(oTable, Util.getProjectId()); }
		},

		exportToExcel: function (oEvent) {

			const sName = oEvent.getSource().getParent().data("tableId") || oEvent.getSource().data("tableId");
			if (!sName) { return; }

			const oTable = this.byId(sName) || sap.ui.getCore().byId(sName);
			if (oTable) { exportFile.exportTable(oTable, Util.getProjectId()); }
			else {
				sap.ui.getCore().getEventBus().publish("menu", "exportExcel", {
					tableId: sName
				});
			}

		},

		_resLoaded: function (value) {
			if (typeof value === "undefined") {
				return this.treeModel().getProperty("/resLoaded");
			}
			this.treeModel().setProperty("/resLoaded", value);
			return null;
		},

		_capLoaded: function (value) {
			if (typeof value === "undefined") {
				return this.treeModel().getProperty("/capLoaded");
			}
			this.treeModel().setProperty("/capLoaded", value);
			return null;
		},

		onRotate: function () {
			const sOrientation = this.uiModel().getProperty("/ui/position") === "Vertical" ? "Horizontal" : "Vertical";
			this.uiModel().setProperty("/ui/position", sOrientation);
		},

		onBack: function () {
			const oRouter = this.oRouter();
			if (oRouter.getHashChanger().getHash() !== "") {
				this._uiModel.setProperty("/ui/sideMenuItem", "workbench");
				oRouter.navTo("workBench", {});
			} else { this.onCancel(); }

		},

		onPageNavigation: function () {

			const oRouter = this.oRouter();
			const treeModel = this.treeModel();
			const sHash = oRouter.oHashChanger.getHash();

			switch (sHash) {
				case "":
					this.uiModel().setProperty("/ui/visible", true);
					this.uiModel().setProperty("/ui/btnGantt", true);
					this.uiModel().setProperty("/ui/btnResource", true);
					this.uiModel().setProperty("/ui/persoId", "idTreeTable");

					if (!Util.getProjectId()) { return; }
					const oTreeTable = Util.ProjectTree();
					treeModel.setProperty("/firstTimeDataLoaded", true);
					sap.ui.getCore().getEventBus().publish("Tab", "TabSelected", this);
					sap.ui.getCore().getEventBus().publish("main", "updateModel", this);
					oTreeTable.setSelectedIndex(Util.getTreeIndex());
					break;
				case "ganttApp":
				case "project":
					this.uiModel().setProperty("/ui/visible", false);
					this.uiModel().setProperty("/ui/btnGantt", false);
					this.uiModel().setProperty("/ui/btnResource", true);
					this.uiModel().setProperty("/ui/relation", true);
					this.uiModel().setProperty("/ui/persoId", "GanttProjectTable");
					break;
				case "resource":
				case "capacity":
					this.uiModel().setProperty("/ui/visible", false);
					this.uiModel().setProperty("/ui/relation", false);
					this.uiModel().setProperty("/ui/btnGantt", true);
					this.uiModel().setProperty("/ui/btnResource", true);
					this.uiModel().setProperty("/ui/persoId", "GanttProjectSimTable");
					break;
				case "relations":
					break;
			}
		},

		onCancel: function () {
			this.saveDialog(() => {

				const oModel = this.mainModel();
				oModel.callFunction(
					"/backendfunction", {
					method: "GET",
					urlParameters: {
						Action: "USER_COMMANDS",
						Name: "CLEAR",
						Value: ""
					},
					success: (oData, response) => {
						sap.ui.getCore().getEventBus().publish("project", "reset", this);
						const oRouter = this.oRouter();
						if (this._uiModel.getProperty("/ctrl/defaultApp")) {
							oRouter.navTo("workBench", {});
							this._uiModel.setProperty("/ui/sideMenuItem", "workbench");
						} else {
							oRouter.navTo("ganttAPP", {});
							this._uiModel.setProperty("/ui/sideMenuItem", "gantt");
						}
						this.onPageNavigation();
					},
					error: function (oError) { }
				});
			});
		},

		saveDialog: function (action) {

			if (this.uiModel().oData.toolBar.btnSave) {

				let dialog = new sap.m.Dialog("idSaveDialog", {
					title: "Unsaved Changes",
					type: "Message",
					state: sap.ui.core.ValueState.Warning,
					contentWidth: "345px",
					contentHeight: "8.5rem",
					content: new sap.m.Text({
						text: "Changed data will be lost.\n\nDo you want to save?",
						textAlign: "Center"
					}),
					buttons: [new sap.m.Button({
						text: "Yes",
						width: "6rem",
						type: "Accept",
						press: () => {
							this.save(action);
							dialog.close();
						}
					}), new sap.m.Button({
						text: "No",
						width: "6rem",
						type: "Reject",
						press: () => {
							dialog.close();
							action();
						}
					}), new sap.m.Button({
						text: "Cancel",
						width: "6rem",
						type: "Ghost",
						press: () => {
							dialog.close();
						}
					})],
					afterClose: function () {
						dialog.destroy();
						dialog = null;
					}
				}).addStyleClass("sapUiSizeCompact").addStyleClass("intervalDialog").addStyleClass("saveDialog");

				dialog.open();
			} else {
				action();
			}
		},

		unlockProject: function () {
			this.mainModel().callFunction(
				"/backendfunction", {
				method: "GET",
				urlParameters: {
					Action: "USER_COMMANDS",
					Name: "UNLOCK",
					Value: ""
				},
				success: function (oData, response) { }
			});
		},

		onEditPress: function (oEvent) {

			const sCurStatus = this.uiModel().oData.toolBar.chgMode ? "DISPLAY" : "CHANGE";
			const oUrlParameters = {
				Mode: sCurStatus
			};

			this.mainModel().callFunction(
				"/toggleMode", {
				method: "GET",
				urlParameters: oUrlParameters,
				success: ({ flag }, response) => {
					this.setChangeMode(flag || (Util.editMode() && Util.testMode()));
					this.projectHeader();
				},
				error: function (oError) { }
			});
		},

		projectHeader: function (bInitial) {
			if (typeof (bInitial) === "boolean" && bInitial) {
				const toolBar = {
					btnEdit: false,
					btnSave: false,
					btnOpen: true,
					btnRecalc: false,
					chgMode: false,
					chgBtnIcon: "sap-icon://edit",
					chgBtnText: "Change",
					SalesOrdersTab: false,
					PurchaseOrdersTab: false,
					progressTab: false,
					milestoneTab: false,
					toolBarsActive: false,
					cfgResoucePlan: false,
					cfgCapacityPlan: false,
					detCtcPlanTab: false,
					riskManagementTab: false,

				};
				this.uiModel().setProperty("/toolBar", toolBar);
				this.uiModel().setProperty("/ctrl/edit", false);
				return;
			}
			Util.getProjHdr(this.mainModel(), this._uiModel);
		},

		setSaveDirtyFlag() {
			Util.setGlobalVar("GCL_SCREEN->LCL_CELEM->DIRTY", "X", null, function () {
				Util.getProjHdr(this._mainModel, this._uiModel);
			}.bind(this));
		},

		setChangeMode: function (sMode) {
			const sTitle = this.uiModel().oData.ui.projectTitle;
			this.uiModel().setProperty("/ctrl/edit", sMode);

			sap.ui.getCore().getEventBus().publish("Main", "EditToggle", {
				edit: Util.editMode(!!sMode)
			});

			if (!sMode) {
				sap.ui.getCore().getEventBus().publish("Main", "DisplayClicked", this);
				this.uiModel().setProperty("/ui/projectTitle", sTitle.replace(Util.resText("S14"), Util.resText("S13")));
			} else {
				sap.ui.getCore().getEventBus().publish("Main", "EditClicked", this);
				this.uiModel().setProperty("/ui/projectTitle", sTitle.replace(Util.resText("S13"), Util.resText("S14")));
			}
			Util.setAppSubTitle(this.uiModel().getProperty("/ui/projectTitle"));

		},

		onMenuButtonPress: function () {
			const toolPage = this.byId("toolPage");
			toolPage.setSideExpanded(!toolPage.getSideExpanded());
		},

		onRecalculate: function (oEvent) {

			const oUrlParameters = {
				Action: "RECALC",
				Name: "RECALC",
				Value: "X"
			};
			srvMessages.show("Recalculating...");
			this.mainModel().callFunction(
				"/backendfunction", {
				method: "GET",
				urlParameters: oUrlParameters,
				success: (oData, response) => {

					Util.saveTreeIndex(Util.ProjectTree().getSelectedIndex());
					this.refreshTree();

					const oNavTabBar = Util.getIconTabBar();
					oNavTabBar?.fireSelect();

					srvMessages.hide();
					console.log("close_dialog");

				},
				error: function (oError) {
					srvMessages.hide();
				}
			});
		},

		onSavePress: function (oEvent) {
			this.save();
		},

		save: function (callBack) {
			const oUrlParameters = {
				Action: "SAVE",
				Name: "SAVE",
				Value: "X"
			};

			srvMessages.show("Saving Data");
			this.mainModel().callFunction(
				"/backendfunction", {
				method: "GET",
				urlParameters: oUrlParameters,
				success: (oData, response) => {
					srvMessages.hide();
					if (callBack) {
						callBack();
						return;
					}
					if (oData.results[0].messageType === "R") {

						const returnTab = JSON.parse(oData.results[0].messageText);
						this._treeModel.setProperty("/retTable", returnTab.reduce(function (acc, row) {
							switch (row.TYPE) {
								case "I":
									row.TYPE = "Information";
									break;
								case "E":
									row.TYPE = "Error";
									break;
								case "W":
									row.TYPE = "Warning";
									break;
								case "S":
									row.TYPE = "Success";
									break;
								default:
									row.TYPE = "Error";
							}
							acc.push(row);
							return acc;
						}, []));

						Fragment.load({
							name: "com.noveco.pmwb.view.f.returnTable",
							controller: this
						}).then((oFragment) => {
							this._oRetError = oFragment;
							this.getView().addDependent(this._oRetError);
							this._oRetError.setModel(this._treeModel);
							this._oRetError.open();
						});

					} else { Util.showMsg(oData.results[0].messageText); }
					this.projectHeader();

					const oTreeTable = Util.ProjectTree();
					oTreeTable.setSelectedIndex(Util.getTreeIndex());

					const oNavTabBar = Util.getIconTabBar();
					sap.ui.getCore().getEventBus().publish("action", "noTabReload", "noReload");
					oNavTabBar?.fireSelect();

					this.setChangeMode(false);
				},
				error: function (oError) {
					srvMessages.hide();
				}
			});
		},

		fnFloat2: function () {
			return Util.floatType(2);
		},
		fnFloat1: function () {
			return Util.floatType(1);
		},
		fnFloat0: function () {
			return Util.floatType(0);
		},
		formatNumber: function (number, decimals = 0) {
			const oFormat = sap.ui.core.format.NumberFormat.getFloatInstance(Util.floatType(decimals).oFormatOptions);
			return oFormat.format(number);
		},

		getHistoryListIcon: function (iconCode) {
			return constParam.treeIcon(iconCode);
		},

		finalize: function () {
			srvMessages.hide();
			if (Util.ProjectTree()) { Util.ProjectTree().collapseAll(); }

			this.setChangeMode(false);
			if (Util.ProjectTree()) { Util.ProjectTree().expandToLevel(2); }
			this.firstTimeDataLoaded = true;

			Util.setGlobalVar("T1-ACTIVETAB", Util.getNavigationKey(), this.getOwnerComponent().getModel("mainModel"));
			this.initKeyFigures();
			this.getBackEndTableSettings("/ColumnSet", "columns");
			this.getBackEndTableSettings("/LtdxtSet", "variants", () => {
				sap.ui.getCore().getEventBus().publish("settings", "Init", this);
				sap.ui.getCore().getEventBus().publish("ProjectReset", "Open", this);
				this._resLoaded(false);
				this._capLoaded(false);
			});
			this.fetchTreeData();
		},

		postOpenDialogAction: function (sProjectId, parameters) {
			let parameter = { ...parameters, proj: sProjectId } || {};
			parameter.Pspid = sProjectId;

			srvMessages.show("Loading Data");

			function callOpenProject() {

				this.mainModel().callFunction(
					"/openProject", {
					method: "GET",
					urlParameters: {
						Parameter: JSON.stringify(parameter)
					},
					success: (oData) => {
						if (oData.PspidExt.length === 0) {
							this.onCancel();
							return;
						}

						if (parameter) {
							parameter.proj = sProjectId;
						}
						else {
							parameter = {};
						}
						parameter.Pspid = sProjectId;

						let titleStr = oData.Title;
						titleStr = titleStr.slice(0, titleStr.indexOf("-")) + Util.resText("S13") + " " + titleStr.slice(titleStr.indexOf("-"));

						this.uiModel().setProperty("/ui/projectTitle", oData.PspidExt + " " + titleStr);
						this.uiModel().setProperty("/ui/projectAvatar", oData.User);
						Util.setCurrency(oData.Currency || "USD");

						Util.setAppSubTitle(this.uiModel().getProperty("/ui/projectTitle"));

						const recalculateFlag = oData.Status;
						if (recalculateFlag === "@1B@") {
							this.openDataRecalcDialog();
						}
						console.log("openProject");
						this.finalize.call(this);
					},
				});
			}
			this.mainModel().callFunction("/openDialogPost", {
				method: "GET",
				urlParameters: {
					Parameter: JSON.stringify(parameter)
				},
				success: (oData) => {
					if (!oData.PostDialog) { return; }
					callOpenProject.call(this);
				}
			});
		},

		getOPFormData: function (bProjListRefresh) {
			const oModel = this.mainModel();
			if (bProjListRefresh) {
				oModel.read("/ProjectSet", {
					success: (oData) => {
						this.f4Model().setProperty("/project_pick", oData.results);
					},
					error: function () { }
				});
			}
		},

		setOPFilter: function () {

			// clear search parameters
			this.oOpenPrjCtrl.getById("inputProject").setValue("");
			this.oOpenPrjCtrl.getById("inputWBS").setValue("");
			this.oOpenPrjCtrl.getById("inputPlanningDate").setValue("");
			this.oOpenPrjCtrl.getById("inputPersResp").setValue("");

			const oFilter = [];
			oFilter.push(new sap.ui.model.Filter("Type", sap.ui.model.FilterOperator.EQ, "2"));
			sap.ui.getCore().byId("idOpenFragment--idProjectListTable").getBinding("rows").filter(oFilter);

		},

		initKeyFigures: function () {
			const oModel = this.mainModel();
			oModel.callFunction(
				"/getKpiKeyFig", {
				method: "GET",
				urlParameters: {
					type: "PERVIEW_KF"
				},
				success: (oData, response) => {
					this.treeModel().setProperty("/kpi_params", oData.results);
				}
			});
		},

		loadProjectData: function (sProjectId, parameter) {
			if (this._oPopover) {
				this._oPopover.close();
				this._oPopover.destroy();
				this._oPopover = null;
			}
			this.postOpenDialogAction(sProjectId, parameter);
		},

		getBackEndTableSettings: function (sEntitySet, sType, callFunc) {

			const oModel = this.getOwnerComponent().getModel("mainModel");
			oModel.read(sEntitySet, {
				success: (oData) => {
					Util.setAbapToUiTableSetings(sType, oData.results);
					if (callFunc) { callFunc(); }
				}
			});
		},

		setupTable: function (oTable, sRowPath, oModel) {
			oTable.bindRows({
				path: sRowPath,
				parameters: {
					arrayNames: ["nodes"]
				}
			});
			if (oModel) { oTable.setModel(oModel); }
		},

		refreshTree: function () {
			this.fetchTreeData();
			this.projectHeader();
		},

		fetchTreeData: function (refreshTreeOnly = false) {
			Util.setBusyTreePanel(true);
			Util.setBusyTabPanel(true);

			const oModel = this.mainModel();

			oModel.read("/ProjectNodeSet", {
				success: (oData) => {
					Util.setBusyTreePanel(false);
					Util.setBusyTabPanel(false);

					if (oData.results.length === 0) {
						return;
					}

					const results = Util.jsonDecimalConversion(oData.results, "NOVECO.UI5_PMWB_SRV.ProjectNode");
					this.treeModel().setProperty("/oData", oData.results);
					const treeData = Util.buildTree(results, "Id", "ParentId", "000000");

					this.treeModel().setProperty("/treePath", Util.getChildren(treeData, "/rows/nodes/0"));
					this.treeModel().setProperty("/rows", treeData);

					//
					this.projectHeader();
					if (this.firstTimeDataLoaded) {
						Util.ProjectTree().setSelectedIndex(0);
						Util.setGlobalVar("GV_RES_RELOAD", "X");
						Util.setGlobalVar("GV_CAP_RELOAD", "X");
						this.firstTimeDataLoaded = false;
						sap.ui.getCore().getEventBus().publish("gantt", "Init", this.treeModel());
					} else {
						Util.ProjectTree().setSelectedIndex(Util.getTreeIndex());
					}

				},
				error: () => {
					Util.setBusyTabPanel(false);
					Util.setBusyTreePanel(false);
				}
			});

		},

		fetchCalendarData: function (oModel, start, end) {

			this.mainModel().callFunction("/getFactoryCalendar", {
				method: "GET",
				urlParameters: {
					startDate: start,
					endDate: end
				},
				success: (oCalData) => {

					const calendar = oCalData.results.reduce(function (acc, row) {
						const oDate = new Date(row.Date);
						// const calRecord = acc.find(x => x.oEnd - oDate === -86400000);
						const formatDate = row.Date.replaceAll("-", "");
						// console.log(calRecord);
						// if (calRecord) {
						// calRecord.oEnd = oDate;
						// calRecord.Finish = formatDate + "235999";
						// } else {
						acc.push({
							Start: formatDate + "000000",
							oStart: oDate,
							oEnd: oDate,
							Finish: formatDate + "235999"
						});
						// }

						return acc;
					}, []);
					// calendar limit 100 entries? 
					oModel.setProperty("/calendar", calendar.slice(0, 365));
					// oModel.setProperty("/calendar1", calendar.slice(100));
					// load calendar
					// jQuery.sap.require("sap.gantt.def.cal.TimeInterval");
				}
			});
		},

		handleDlgConfirmWbs: function (event) {

			const sInputFrom = event.getSource()._getPage1().getContent()[0].getContent()[1].getItems()[0].getProperty("value"),
				sInputTo = event.getSource()._getPage1().getContent()[0].getContent()[1].getItems()[1].getProperty("value");

			Fragment.byId("idOpenFragment", "inputWBS").setValue(sInputFrom);
			this.f4Model().setProperty("/toRange", sInputTo, true);

			if (sInputTo === "" || !sInputTo) {
				Fragment.byId("idOpenFragment", "idRangeActiveIcon").setVisible(false);
			} else {
				Fragment.byId("idOpenFragment", "idRangeActiveIcon").setVisible(true);
				Fragment.byId("idOpenFragment", "idRangeActiveIcon").setTooltip("Range: " + sInputFrom + " - " + sInputTo);
			}
		},

		openDataRecalcDialog: function () {

			this.confirmRefreshDialog = new sap.m.Dialog({
				icon: sap.ui.core.IconPool.getIconURI("message-information"),
				title: "Recalculate?",
				content: [
					new sap.m.VBox({
						items: [
							new sap.m.Text({
								text: Util.resText("P50").split(".")[0] + "." // "Actual Cost and/or PO Commitments where posted."
							}),
							new sap.m.Text({
								text: Util.resText("P50").split(".")[1] //[0]"Recalculate Forecast?"
							})
						]
					})
				],
				type: sap.m.DialogType.Message,
				buttons: [
					new sap.m.Button({
						text: "Yes",
						press: () => {
							this.onRecalculate();
							this.confirmRefreshDialog.close();
						},
					}),
					new sap.m.Button({
						text: "No",
						press: () => {
							this.confirmRefreshDialog.close();
						},
					})
				]
			}).addStyleClass("sapUiSizeCompact").addStyleClass("intervalDialog");
			this.confirmRefreshDialog.open();
		},

		onCommentsPress: function (oEvent) {

			const oDataModel = this.getOwnerComponent().getModel("mainModel");

			if (!this._dialog) {
				this._dialog = new sap.m.Dialog({
					id: oEvent.getSource().data("Name"),
					title: "Comments",
					type: "Standard",
					resizable: false,
					stretch: true,
					content: new sap.ui.xmlfragment(this.getView().getId(), "com.noveco.pmwb.view.f.Comments", this),

					beginButton: new sap.m.Button({
						text: "OK",
						type: "Accept",
						press: () => {
							this._dialog.close();
						}
					}),
					afterClose: () => {
						this._dialog.destroy();
						this._dialog = null;
					}
				})
					.addStyleClass("medSizeDialog")
					.addStyleClass("intervalDialog")
					.addStyleClass("maxTextHeight");

				this._dialog.setModel(this._oModel);
				this._dialog.setModel(this.getOwnerComponent().getModel("i18n"), "i18n");

				const oTable = this.byId(this.getView().getId() + "--idCommentsTable");
				const btn = this.byId(this.getView().getId() + "--idVarianTreeTable");

				oTable.bindRows({
					path: "/comments"
				});

				oTable.attachBrowserEvent("dblclick", function (event) {

					const value = event.target.value;
					if ($(event.target.parentElement).hasClass("dblClick") || $(event.target.parentElement.parentElement).hasClass("dblClick")) {
						let dialog = new sap.m.Dialog({
							title: "Comments",
							type: "Message",
							resizable: true,
							draggable: true,
							contentWidth: "900px",
							content: [
								new sap.m.TextArea("DialogTextarea", {
									width: "100%",
									value: value,
									growing: true,
									editable: false,
									rows: 15
								})
							],

							endButton: new sap.m.Button({
								text: "OK",
								type: "Accept",
								press: function () {
									dialog.close();
								}
							}),
							afterClose: function () {
								dialog.destroy();
								dialog = null;
							}

						}).addStyleClass("sapUiSizeCompact").addStyleClass("intervalDialog");
						dialog.open();
					}
				});

				const tabVariant = oEvent.getParameter("id").indexOf("idForecast") > 0 ? "CMNT" : "CMMD";
				const oColumns = Util.getTableColumns(tabVariant);

				const tabIdent = "idCommentsTable";
				// set custom data to identify call
				this.byId("idCommentToolbar").addCustomData(new sap.ui.core.CustomData({
					key: "persoId",
					value: tabIdent
				}));
				this.setTableColumns(oColumns, tabIdent, "NOVECO.UI5_PMWB_SRV.ForecastComments", "columns_comm", oTable);

				btn.addCustomData(new sap.ui.core.CustomData({
					key: "profile",
					value: oColumns[0].Variant
				}));

			}

			oDataModel.read("/ForecastCommentsSet", {
				success: (oData) => {
					this._oModel.setProperty("/comments", oData.results);
				}
			});
			this._dialog.open();
		},

		onSelectProfile: function (profile, sHandle, context) {
			let sTableId, sMetaData, sColPath;

			if (sHandle === "HIST") {
				sTableId = this.getView().getId() + "--idHistoryTable";
				sMetaData = "NOVECO.UI5_PMWB_SRV.ForecastHistory";
				sColPath = "historyColumns";
			} else
				if (sHandle === "PRJT") {
					sTableId = "idTreeTable";
					sMetaData = "NOVECO.UI5_PMWB_SRV.ProjectNode";
					sColPath = "columns";
				} else { return; }

			const sTabVariant = profile;

			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/getProfile", {
				method: "GET",
				urlParameters: {
					report: "/NOVECO/EPM_WORKBENCH",
					handle: sHandle,
					variant: sTabVariant
				},
				success: (oData) => {
					this._treeModel.setProperty("/" + sColPath, Util.sortColumns(oData.results));
					this.setTableColumns(oData.results, sTableId, sMetaData, sColPath, context.byId(sTableId));
				},
			});
		},

		closeRetDialog: function () {
			console.log("close");
			if (this._oRetError) {
				this._oRetError.close();
				this._oRetError.destroy();
				this._oRetError = undefined;
			}
		},

		onPersoButtonPressed: function (oEvent) {
			const idTable = oEvent.getSource().getParent().data().persoId;
			if (this["_oTPC" + idTable]) { this["_oTPC" + idTable].openDialog(Util.get_oTPC_dialog_params()); }
		},

		onPersoRestore: function (oEvent) {
			const idTable = oEvent.getSource().getParent().data().persoId;
			if (this["_oTPC" + idTable]) { Util.onPersoRestore(this["_oTPC" + idTable]); }
		},

		onTest: function () {

			sap.ui.getCore().createComponent({
				name: "com.noveco.ProjectSelectScreen",
				url: "/sap/bc/ui5_ui5/noveco/projectselsrc",
				async: true,
				componentData: {
					startupParameters: {
						loadForm: "form",
						report: "/NOVECO/SELECT_PROJECTS"
					},
				},
				manifest: true
			}).then((oComp) => {
				if (!this._selectionScreenDialog) {
					this._selectionScreenDialog = new sap.m.Dialog("idSSDialog", {
						contentHeight: "100%",
						title: this.get18nText("labelSelectProject"),
						type: "Standard",
						resizable: false,
						draggable: true,
						stretch: false,
						content: new sap.ui.xmlfragment("selectScreen", "com.noveco.pmwb.view.f.selectionScreen", this),
						beginButton: new sap.m.Button({
							text: this.get18nText("labelOk"),
							type: "Accept",
							press: () => {

								Promise.all([
									Fragment.byId("selectScreen", "appContainer").getComponentInstance().getAggregation("rootControl").getController().createVariant()
								])
									.then((action) => {
										this.selectionScreen(action);
										this._selectionScreenDialog.close();
									});
							}
						}),
						endButton: new sap.m.Button({
							text: this.get18nText("labelCancel"),
							type: "Reject",
							press: () => {
								this._selectionScreenDialog.close();
							}
						}),
						afterClose: () => {
							this._selectionScreenDialog.destroy();
							this._selectionScreenDialog = null;
						}
					});
				}
				this._selectionScreenDialog.addStyleClass("selectScreenDialog");
				this._selectionScreenDialog.open();
				Fragment.byId("selectScreen", "appContainer").setComponent(oComp);
			}).catch((oError) => {
				jQuery.sap.log.error(oError);
			});

		},

		selectionScreen: function (oSelScreenInst) {

			const params = oSelScreenInst[0].params;
			const range = oSelScreenInst[0].texpr;
			if (!params.find(x => x.selname === "CN_PROJN") &&
				!params.find(x => x.selname === "CN_PSPNR") &&
				!params.find(x => x.selname === "CN_NETNR")) { return; }
			this.getOwnerComponent().getModel("mainModel").callFunction("/getProjListFromVariant", {
				urlParameters: {
					JsonVariant: JSON.stringify(params),
					JsonTexpr: JSON.stringify(range)
				},
				success: (oData) => {
					const treeData = Util.buildTree(oData.results, "Id", "Parent", "000000");
					this._treeModel.setProperty("/selProjRows", treeData);
				}
			});
		},

	});

});