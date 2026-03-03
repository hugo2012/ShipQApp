/* eslint-disable max-len */
sap.ui.define([
	"com/noveco/pmwb/utils/serverMessages",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/controller/baseController",
	"sap/ui/events/KeyCodes",
	"sap/ui/core/Fragment",
	"com/noveco/pmwb/controller/OpenProject.controller",
	"com/noveco/pmwb/utils/persoUtils",
	"com/noveco/pmwb/custom/Label",
], function (srvMessages, Util, baseController, keyCodes, Fragment, openProjectController, persoUtils, customLabel) {
	"use strict";

	return baseController.extend("com.noveco.pmwb.controller.app", {

		oOpenPrjCtrl: new openProjectController(),

		onInit: function () {
			Util.ui5_version();
			const oView = this.getView();

			$(window).on("beforeunlolad", (event) => {
				if (!window._show_message) {
					return "message";
				}
				return null;
			});

			// init controllers
			srvMessages.initSrvMessages(this, this.getView());
			// init extra icons
			Util.setIconsPool();

			// init message toolbar
			this._Page = this.byId("wrapPage");
			Util.setCurrentPage(this._Page);
			Util.setAppView(this);

			// set view models

			this._treeModel = this.treeModel();
			this._uiModel = this.uiModel();
			this._oModel = this.mainModel();
			this._f4Model = this.f4Model();

			oView.setModel(this._treeModel);
			oView.setModel(this._uiModel, "header");

			Util.oDataModel(this._oModel);

			oView.setModel(this.getOwnerComponent().getModel("images"), "images");

			this.projectHeader(true);
			this.getOPFormData();

			this.setBackEndPing();
			this.getConfig();

			this.mainModel().callFunction(
				"/backendfunction", {
				method: "GET",
				urlParameters: {
					Action: "GETHOST",
					Name: "GETHOST",
					Value: "GETHOST"
				},
				success: (oData, response) => {
					let uri;
					// internal use webide configuration
					if (this.getOwnerComponent().getModel("mainModel")._getServerUrl().includes("//webide")) {
						uri = oData.results[0].__metadata.uri.split("/");
						uri = `${uri[0]}//${uri[2]}`;
					} else {
						uri = this.getOwnerComponent().getModel("mainModel")._getServerUrl().replace(/\/\s*$/, ""); // remove leading slash
					}
					Util.setHostUrl(uri);
					console.log(uri);
					if (oData.results.length !== 0) {
						Util.setRFCHostUrl(oData.results[0].Name);
						console.log(oData.results[0].Name);
					}
				},
				error: function (oError) { }
			});

			this.ext_callId = null;

			const parameters = sap.ui.component(sap.ui.core.Component.getOwnerIdFor(this.getView())).getComponentData().startupParameters;
			if (parameters?.projectId) { this.ext_callId = parameters.projectId[0]; }
			if (parameters?.vernr) { this.ext_vernr = parameters.vernr[0]; }
			if (parameters?.posid) { this.ext_posid = parameters.posid[0]; }

			document.addEventListener("keydown", function onPress(event) {
				if (event.keyCode === keyCodes.TAB) {
					event.preventDefault();
				}
			});

			const toolBarFragment = "com.noveco.pmwb.view.f.appToolbarWBFLP";
			const oRenderer = sap.ushell.Container.getRenderer("fiori2");
			oRenderer.addHeaderEndItem("sap.ushell.ui.shell.ShellHeadItem", {
				id: "novecoLogo",
				icon: $.sap.getModulePath("com.noveco.pmwb", "/images/noveco_name.svg")
			}, true).addStyleClass("noveco_logo");


			Fragment.load({
				name: toolBarFragment,
				controller: this
			})
				.then((frag) => {
					frag.forEach(x => this.byId("appToolBarHeader").addContent(x));
				});

			this.routerMatchEvents();

			this.byId("idSideNavigation").attachItemSelect((oEvent) => {
				this.onSideNavigationItem(oEvent);
			});

			setTimeout(() => {
				this.checkExtCall();
			}, 3000);

		},

		getConfig: function () {
			this.mainModel().callFunction(
				"/getConfig", {
				method: "GET",
				success: ({ getConfig }) => {
					const [grouptingSeparator, decimalSeparator] = getConfig.decimalNotation === "X" ? [",", "."] : [".", ","];
					Util.setLocationSettings(grouptingSeparator, decimalSeparator);
					Util.setDateFormat(getConfig.dateFormat);
					this.uiModel().setProperty("/config", {
						fnResource: getConfig.cfgResourcePlan,
						fnCapacity: getConfig.cfgCapacityPlan,
						licensed: getConfig.licensed,
						dateFormat: Util.getDateFormat(),
					});
					if (!getConfig.licensed) {
						this.byId("toolPage").addStyleClass("hideBusyIndicator");
						this.byId("toolPage").setBusy(true);
					}
				}
			});
		},

		routerMatchEvents: function () {

			const oRouter = sap.ui.core.UIComponent.getRouterFor(this);

			const oDataModel = this.getOwnerComponent().getModel("mainModel");
			oDataModel.getMetaModel().loaded().then(() => {
				if (this._uiModel.getProperty("/ctrl/defaultApp")) { oRouter.navTo("workBench", {}); }
				else {
					oRouter.getTargets().getTarget("workBench")._load();
					oRouter.navTo("ganttAPP", {});
				}
			});

			oRouter.attachRoutePatternMatched((oEvent) => {
				const routerPatern = oEvent.getParameter("name");
				switch (routerPatern) {
					case "ganttAPP":
					case "projectGantt":
						this._uiModel.setProperty("/ui/btnReschedule", true);
						this._uiModel.setProperty("/ui/btnRecalcVisible", false);
						this._uiModel.setProperty("/ui/btnResGanttReload", false);
						break;
					case "workBench":
						this._uiModel.setProperty("/ui/btnReschedule", false);
						this._uiModel.setProperty("/ui/btnRecalcVisible", true);
						this._uiModel.setProperty("/ui/relation", false);
						this._uiModel.setProperty("/ui/btnResGanttReload", false);
						break;
					case "capacityGantt":
						this._uiModel.setProperty("/ui/btnReschedule", false);
						this._uiModel.setProperty("/ui/btnResGanttReload", false);
						break;
					case "resourceGantt":
						this._uiModel.setProperty("/ui/btnReschedule", false);
						this._uiModel.setProperty("/ui/btnResGanttReload", true);
						break;
				}

				this.getOwnerComponent().getService("ShellUIService").then((oService) => {
					const sTitle = this._uiModel.getProperty("/ctrl/defaultApp") ? this.get18nText("appDefault") : this.get18nText("appGantt");
					oService.setTitle(sTitle);
				},
				);
			});
		},

		onExit: function () {
		},

		checkExtCall: function () {
			if (this.ext_callId) {
				this.mainModel().callFunction(
					"/openDialog", {
					method: "GET",
					urlParameters: {
						Pspid: this.ext_callId,
						Vernr: "", //this.ext_vernr,
						PspidRange: "",
						PosidRange: "",
						PspidTo: "",
						Posid: this.ext_posid ? this.ext_posid : "",
						PosidTo: "",
						PlanPeriod: "",
					},
					success: (oData) => {
						Util.setProjectId(this.ext_callId);
						Util.saveTreeIndex(-1);
						this.loadProjectData(this.ext_callId, {
							open_from: "X"
						});
					}
				});
			}
		},

		onOpenPopover: function (oEvent) {
			let sHandle;
			console.log("profiles load");
			const id = oEvent.getSource().getParent().data().persoId;
			switch (id) {
				case "idHistoryTable":
					sHandle = "HIST";
					const oFilter = [];
					oFilter.push(new sap.ui.model.Filter("Handle", sap.ui.model.FilterOperator.EQ, sHandle));
					Util.onOpenPopover(oEvent, this, oFilter);
					break;
				case "idTreeTable":
					sHandle = "PRJT";
					sap.ui.getCore().getEventBus().publish("menu", "openPersoPopover", oEvent);
					break;
			}

		},

		onOpenPress: async function () {
			const oModel = this.mainModel();
			if (this.uiModel().oData.toolBar.btnSave) {
				oModel.callFunction(
					"/backendfunction", {
					method: "GET",
					urlParameters: {
						Action: "MESSAGE",
						Name: "",
						Value: "SAVE_MESSAGE"
					},
					success: function (oData) { },
				});
			} else if (!this._oPopover) {
				const oPopover = await Fragment.load({
					id: "idOpenFragment",
					name: "com.noveco.pmwb.view.f.OpenProject",
					controller: this
				});
				this.getOPFormData(true);
				const table = this.oOpenPrjCtrl.getById("idProjectListTable");


				this.getOwnerComponent().getModel("mainModel").callFunction(
					"/getProfile", {
					method: "GET",
					urlParameters: {
						report: "/NOVECO/EPM_WORKBENCH",
						handle: "OPLS",
						variant: ""
					},
					success: () => {
						// Profile loaded							
					},
				});



				oModel.callFunction(
					"/appperso", {
					method: "GET",
					urlParameters: {
						Command: "GET",
						Control_id: "idProjectListTable",
						Value: ""
					},
					success: ({ results }) => {
						const PersoData = results?.length ? results[0].PersoString : "{}";
						this._projectListTable = new sap.ui.table.TablePersoController({
							table,
							persoService: persoUtils.PersoService("idProjectListTable", {
								actionModel: oModel,
								oTable: table,
							}, PersoData)
						});

					},
				});
				table.addCustomData(new sap.ui.core.CustomData({
					key: "persoKey",
					value: "PersoTable"
				}));

				this._oPopover = oPopover;
				this.getView().addDependent(this._oPopover);
				this.setupTable(table, "/project_pick", this.f4Model());
				table.setEnableBusyIndicator(true);

				this.setOPFilter();
				this.oOpenPrjCtrl.onInit(this);
				this._oPopover.setModel(this.f4Model());
				this._oPopover.setModel(this._uiModel, "uiModel");
				this._oPopover.open();
			} else {
				this.getOPFormData(true);
				this._oPopover.open();
			}
		},

		afterViewChange: function (oEvent) {

		},

		onExpand: function (oEvent) {
			oEvent.getSource().addCustomData(new sap.ui.core.CustomData({
				key: "persoId",
				value: this._uiModel.getProperty("/ui/persoId")
			}));
			sap.ui.getCore().getEventBus().publish("menu", "expendTree", oEvent);
		},

		closeDialog: function (event) {

			if (event) {
				this.loadProjectData(Util.getProjectId(), {
					cancel: true
				});
			}

			this._oIntervalDialog.close();
			this._oIntervalDialog.destroy();
			this._oIntervalDialog = null;
		},

		copyVersion: function () {

			// srvMessages.show('Loading ...');

			this.loadProjectData(Util.getProjectId(), {
				versi: sap.ui.getCore().byId("idSrcVer").getValue(),
				versi_t: sap.ui.getCore().byId("idDstVer").getValue(),
				copy: sap.ui.getCore().byId("idCopyNetwork").getSelected()
			});

			if (this._oIntervalDialog) {
				this._oIntervalDialog.close();
				this._oIntervalDialog.destroy();
				this._oIntervalDialog = null;
			} else {
				this.closeDialog();
			}
		},

		onSideNavigationItem: function (event) {

			const key = event.getParameter("item").getKey(); // this._uiModel.getProperty('/ui/sideMenuItem');    //
			const current = this._uiModel.getProperty("/ui/sideCurrent");

			const multiuseItem = (sKey) => {
				return ["workbench", "gantt", "cap_gantt", "res_gantt", "gantt_relations"].includes(sKey);
			};

			if (!Util.getProjectId() && key !== "testing") {
				return;
			}

			if (multiuseItem(key) && key === current) {
				return;
			}

			const oRouter = sap.ui.core.UIComponent.getRouterFor(this);
			let UrlString;

			switch (key) {
				case "testing":
					this.onTest();
					break;
				case "gantt_relations":
					oRouter.navTo("relationsMap", {});
					break;
				case "workbench":
					this.onBack();
					break;
				case "gantt":
					if (this._uiModel.getProperty("/ctrl/defaultApp")) { oRouter.navTo("projectGantt"); }
					else { oRouter.navTo("ganttAPP"); }
					break;
				case "cap_gantt":
					oRouter.navTo("capacityGantt", {});
					break;
				case "res_gantt":
					oRouter.navTo("resourceGantt", {});
					break;
				case "VIEW_REP1":
					const sHash = sap.ushell.Container.getService("CrossApplicationNavigation").hrefForExternal({
						target: {
							semanticObject: "noveco_proj_portal_fiori",
							action: "project_review"
						},
						params: {
							projectId: Util.ProjectTree().getBindingInfo("rows").binding.getContextByIndex(0).getObject().ProjId,
						}
					});
					sap.m.URLHelper.redirect(window.location.href.split("#")[0] + sHash, true);
					break;

				case "HISTORY":

					let dialog = new sap.m.Dialog("idLogDialog", {
						contentHeight: "100%",
						title: "Forecast Change History",
						type: "Standard",
						resizable: false,
						stretch: true,
						content: new sap.ui.xmlfragment(this.getView().getId(), "com.noveco.pmwb.view.f.History", this),

						beginButton: new sap.m.Button({
							text: "OK",
							press: function () {
								dialog.close();
							}
						}),
						afterClose: function () {
							dialog.destroy();
							dialog = null;
						}
					});

					dialog.addStyleClass("historyDialog");

					dialog.setModel(this._treeModel);
					dialog.setModel(this.getOwnerComponent().getModel("i18n"), "i18n");

					const oTable = this.byId(this.getView().getId() + "--idHistoryTable");
					const btn = this.byId(this.getView().getId() + "--idVarianTreeTable");

					oTable.bindRows({
						path: "/history"
					});

					const oData = Util.getTableColumns("HIST");
					this._treeModel.setProperty("/historyColumns", oData);

					// select profile
					if (oData.length !== 0) {
						btn.addCustomData(new sap.ui.core.CustomData({
							key: "profile",
							value: oData[0].Variant
						}));
					}

					this.setTableColumns(oData, "idHistoryTable", "NOVECO.UI5_PMWB_SRV.ForecastHistory", "historyColumns", oTable);
					dialog.open();

					const oDataModel = this.getOwnerComponent().getModel("mainModel");

					oDataModel.read("/ForecastHistorySet", {
						success: ({ results }) => {

							results.map(function (row) {
								const convertMS = (milliseconds) => {
									let seconds = Math.floor(milliseconds / 1000);
									let minute = Math.floor(seconds / 60);
									let hour = Math.floor(minute / 60);
									// const day = Math.floor(hour / 24);
									seconds = seconds % 60;
									minute = minute % 60;
									hour = hour % 24;
									return `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}:${seconds.toString().padStart(2, "0")}`;
								};
								row.Sorter = row.Time.ms + row.ChangeDay.getTime();
								row.Time = convertMS(row.Time.ms);
							});

							results.sort(function compare(a, b) {
								if (a.Sorter < b.Sorter) {
									return 1;
								}
								if (a.Sorter > b.Sorter) {
									return -1;
								}
								return 0;
							});
							this._treeModel.setProperty("/history", results);
						}
					});

					this.getOwnerComponent().getModel("mainModel").callFunction(
						"/backendfunction", {
						method: "GET",
						urlParameters: {
							Action: "GET",
							Name: "GET",
							Value: "LOG_TITLE"
						},
						success: ({ results }, response) => {
							this._treeModel.setProperty("/historyTitle", results[0].Value);
						},
					});

					break;

				default:
					const uniqKey = event.getParameter("item").getKey();
					this.getOwnerComponent().getModel("mainModel").callFunction(
						"/backendfunction", {
						method: "GET",
						urlParameters: {
							Action: "PREP_REPORT",
							Name: "PREP_REPORT",
							Value: uniqKey
						},
						success: ({ results }, response) => {
							if (results[0].Value) {
								const projId = Util.ProjectTree().getBindingInfo("rows").binding.getContextByIndex(0).getObject().ProjId;
								UrlString = `${Util.getHostUrl()}${projId};L_CTRL-LOW=${uniqKey}`;
								sap.m.URLHelper.redirect(UrlString, true);
							}
						},
					});
					break;
			}
		},

		setTableColumns: function (oData, sTableId, sMetaTable, sColumnDataPath, oTable, bSaveLayout) {

			const param = {
				oData: oData,
				oModel: this._treeModel,
				tableId: sTableId,
				metaTable: sMetaTable,
				columnDataPath: sColumnDataPath,
				oTable: oTable,
				bSave: bSaveLayout
			};

			Util.setTableColumns(param, this.columnFactory.bind(this), this);

		},

		onPersoButtonPressed: function (oEvent) {
			const idTable = oEvent.getSource().getParent().data("persoId");
			if (this["_oTPC" + idTable]) { this["_oTPC" + idTable].openDialog(Util.get_oTPC_dialog_params()); }
			else if (idTable === "GanttProjectTable") { sap.ui.getCore().getEventBus().publish("menu", "PersoGantt", oEvent); }
			else if (idTable === "idTreeTable") { sap.ui.getCore().getEventBus().publish("menu", "Perso", oEvent); }
		},

		onPersoRestore: function (oEvent) {
			const idTable = oEvent.getSource().getParent().data("persoId");
			if (this["_oTPC" + idTable]) { Util.onPersoRestore(this["_oTPC" + idTable]); }
			else if (idTable === "GanttProjectTable") { sap.ui.getCore().getEventBus().publish("menu", "PersoRestoreGantt", oEvent); }
			else if (idTable === "idTreeTable") { sap.ui.getCore().getEventBus().publish("menu", "PersoRestore", oEvent); }
		},

		fnGanttSchedule: function (oEvent) {
			sap.ui.getCore().getEventBus().publish("menu", "ganttSchedule", oEvent);
		},

		fnReloadSimulation: function (oEvent) {
			sap.ui.getCore().getEventBus().publish("menu", "ReloadSim", oEvent);
		},

		columnFactory: function (sId, sHide, oContext, sColId) {
			const sName = oContext.name;
			const sType = oContext.type;
			const sLabel = oContext["sap:label"];
			const bVisible = oContext["sap:visible"] !== "false" && !sHide;
			const iLen = oContext.maxLength ? parseInt(oContext.maxLength, 10) : 10;
			let sColumnWidth = "5rem";

			switch (sType) {
				case "Edm.String":
					if (sName === "Description" || sName === "Ktext") { sColumnWidth = "20rem"; }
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

			const oTreeColumnFormat = () => {
				if (sName === "Description" || sName === "Ktext" || sName === "POST1") {

					const oText = new sap.m.Label({
						text: {
							path: sName
						},
						design: "{=${Type} === 'PD' || ${Type} === '00'  ? 'Bold' : 'Standard' }",
					});

					const custData = new sap.ui.core.CustomData({
						key: "iconType",
						writeToDom: true,
						value: "{=${Type} === 'PD' ? 'PD' : ( ${Type} === 'PR' ? 'PR' : ( ${Type} === 'NP' ? 'NP' : ( ${Type} === 'NV' ? 'NV' : ( ${Type} === 'NE' ? 'NE' : 'OTHERS' ) )))}"
					});

					const oIcon = new sap.ui.core.Icon({

						src: {
							path: "Type",
							formatter: function (v) {
								let icon;
								switch (v) {
									case "00":
									case "PER":
									case "USR":
										icon = "sap-icon://employee";
										break;
									case "PD":
										// icon = 'sap-icon://extra/splitter';
										icon = "sap-icon://extra/PD";
										break;
									case "PR":
										// icon = 'sap-icon://up';
										icon = "sap-icon://extra/PR";
										break;
									case "NP":
										// icon = 'sap-icon://sys-monitor';
										icon = "sap-icon://extra/NP";
										break;
									case "NV":
										// icon = 'sap-icon://chevron-phase';
										icon = "sap-icon://extra/NV";
										break;
									case "WC":
										icon = "sap-icon://group";
										break;
									case "WRK":
										icon = "sap-icon://factory";
										break;
									case "NE":
										icon = "sap-icon://screen-split-three";
										break;
									default:
										icon = "sap-icon://document-text";
								}
								return icon;
							}
						},
						// color: 
						color: {
							path: "Type",
							formatter: function (v) {
								switch (v) {
									case "PD":
										return "#788DA1";
									case "PR":
										return "#ad7900";
									case "NP":
										return "#55824e";
									case "NV":
										return "#46a240";
									case "NE":
										return "#8bc288";
									case "WC":
										return "#788DA1";
									case "USR":
										return "#788DA1";
									case "WRK":
										return "#788DA1";
									case "PER":
									case "00:":
										return "#788DA1";
									case "ACT":
										return "#1394cb";
									default:
										return "#788DA1";
								}
							}
						},
						// "#788DA1",

						width: "30px",
						visible: true,
						customData: custData
					}).addStyleClass("fontIcon");

					const oHbox1 = new sap.m.HBox(sColId + "HBox1", {
						items: [
							oIcon,
							oText
						]
					});
					return oHbox1;
				} else if (sName === "ExceptionIndicator") {
					const eIcon = new sap.ui.core.Icon({
						src: "{=${ExceptionIndicator} === '@5B@' ? 'sap-icon://circle-task-2' : ( ${ExceptionIndicator} === '@5C@' ? 'sap-icon://circle-task-2' : ( ${ExceptionIndicator} === '@1B@' ? 'sap-icon://alert' : ( ${ExceptionIndicator} === '@5D@' ? 'sap-icon://circle-task-2' : null )))}",
						color: "{=${ExceptionIndicator} === '@5B@' ? 'Positive' : ( ${ExceptionIndicator} === '@5C@' ? 'Negative' : ( ${ExceptionIndicator} === '@1B@' ? 'Negative' : ( ${ExceptionIndicator} === '@5D@' ? 'Critical' : 'Default' )))}",
						width: "15px",
						visible: true
					});
					return eIcon;
				} else if (sName === "EXCEPTION") {
					const eIcon = new sap.ui.core.Icon({
						src: "sap-icon://circle-task-2",
						color: "{=${EXCEPTION}.indexOf('@08')>=0 || ${Icon} === '@ED@' ? 'Positive' : ( ${EXCEPTION}.indexOf('@09')>=0 || ${Icon} === '@ED@' ? 'Critical' : ( ${EXCEPTION}.indexOf('@0A')>=0 || ${Icon} === '@ED@' ? 'Negative' : null ))}",
						width: "15px",
						visible: true
					}).addStyleClass("alignCenter");
					return eIcon;
				} else if ((sName === "Plfaz" || sName === "Plsez") && sColId.indexOf("GanttProjectTable") !== -1) {
					const eDatePicker = new sap.m.DatePicker({
						dateValue: "{" + sName + "}",
						editable: {
							parts: [{
								path: "/edit"
							}, {
								path: "Plfaz"
							}],
							formatter: function (sEdit, sDate) {
								return sEdit && sDate;
							}
						}
					});
					return eDatePicker;
				}
				if (sName === "SELECT_BOX") {
					const chkBox = new sap.m.CheckBox({
						selected: {
							path: sName
						},
						select: function (event) { }
					});
					return chkBox;
				}
				return null;
			};

			let hAlign;
			if (["ExceptionIndicator", "CtcNegative", "Zeroed", "IconDetails"].includes(sName)) {
				hAlign = "Center";
			} else if (sType?.includes("Decimal")) {
				hAlign = "End";
			} else {
				hAlign = "Begin";
			}

			let type;
			if (sType.includes("Decimal") && sName !== "DeficitP") {
				type = Util.floatType(2);
			} else if (sType.includes("Decimal")) {
				type = Util.floatType();
			} else if (sType.includes("DateTime")) {
				type = oDateFormat;
			} else {
				type = new sap.ui.model.type.String();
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

				template: oTreeColumnFormat() || new customLabel({
					text: {
						path: sName,
						type
					},
					wrapping: false,
					disabled: { path: "", formatter: (row) => row?.Type !== "PD" && row?.Type !== "00" && !row?.PlanAllowed && !sColId.includes("idHistory") },
					design: { path: "Type", formatter: (v) => v === "PD" || v === "00" ? "Bold" : "Standard" }
				}),
				hAlign
			});

		}

	});

});