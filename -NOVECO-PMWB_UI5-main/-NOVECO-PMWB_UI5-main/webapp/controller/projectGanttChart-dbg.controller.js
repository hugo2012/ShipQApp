sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/utils/serverMessages",
	"com/noveco/pmwb/utils/ganttChartUtils",
	"sap/ui/core/Fragment",
	"sap/ui/model/Filter",
	"sap/gantt/misc/Format",
	"sap/gantt/misc/Utility",
	"com/noveco/pmwb/utils/constParam",
	"com/noveco/pmwb/controller/ganttUtilizationView.controller",
	"com/noveco/pmwb/controller/ganttCapUtilizationView.controller",
	"com/noveco/pmwb/utils/jsonDynTable",
	"com/noveco/pmwb/custom/Text"

], function (Controller, Util, srvMessages, chartUtil, Fragment, Filter, Format, Utility, constParam,
	utilizationViewController, capUtilizationView, dynTable, Text) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.projectGanttChart", {

		chartUtil: chartUtil,

		onInit: function () {

			console.log("initProjectGantt");

			sap.ui.getCore().getEventBus().subscribe("gantt", "Init", this.initGantt, this);
			sap.ui.getCore().getEventBus().subscribe("Main", "EditToggle", this.editToggle, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onCancelGantt, this);
			sap.ui.getCore().getEventBus().subscribe("Plfaz", "datePicker", this.datePickerChange, this);
			sap.ui.getCore().getEventBus().subscribe("Plsez", "datePicker", this.datePickerChange, this);
			sap.ui.getCore().getEventBus().subscribe("gantt", "schedType", this.schedTypeChange, this);
			sap.ui.getCore().getEventBus().subscribe("gantt", "inputDuration", this.inputDurationChange, this);
			sap.ui.getCore().getEventBus().subscribe("menu", "PersoRestoreGantt", this.appMenuButtons, this);
			sap.ui.getCore().getEventBus().subscribe("menu", "PersoGantt", this.appMenuButtons, this);
			sap.ui.getCore().getEventBus().subscribe("menu", "ganttSchedule", this.menuReschedule, this);
			sap.ui.getCore().getEventBus().subscribe("menu", "expendTree", this.appMenuButtons, this);
			sap.ui.getCore().getEventBus().subscribe("gantt", "navigateById", this.onExtLinkPress, this);
			sap.ui.getCore().getEventBus().subscribe("gantt", "refreshTree", this.checkAllocations, this);
			sap.ui.getCore().getEventBus().subscribe("gantt", "highlightRows", this.highlightRows, this);
			sap.ui.getCore().getEventBus().subscribe("gantt", "selectRow", this.utilizationAllocateDeallocate, this);

			this.ganttUndo = [];
			this._showKpi = {
				status: false,
				type: null,
				name: null
			};

			this._oModel = this.getOwnerComponent().getModel("ganttModel");
			this._oModel.setSizeLimit(2000);
			this._textModel = this.getOwnerComponent().getModel("text");
			this._oModel.setData({
				edit: false,
				zoomStrategy: constParam.zoomStrategy()
			});

			this._uiModel = this.uiModel();
			this._treeModel = this.treeModel();
			this._mainModel = this.mainModel();

			this._uiModel.oData.ganttSettings = {
				autoReschedule: true,
				criticalPath: true,
				chanNoGaps: false,
				fromNP: false,
				resNoGaps: true,
				earliestDatesVisible: false,
				latestDatesVisible: false,
				pocVisible: false,
				durationVisible: false,
				relationsVisible: true,
				warnings: false,
				simulation: true,
				milestonesVisible: true, //this._uiModel.oData.toolBar.milestoneTab
				earlyStart: false,
			};

			const oView = this.getView();
			oView.setModel(this._oModel);
			oView.setModel(this._uiModel, "header");

			chartUtil.setTableBinding("/rows", this.byId("GanttProjectTable"));
			chartUtil.initAxitTimeHorizon(this.byId("GanttProject"), this._treeModel.getProperty("/oData"), true);

			this.attachEvents();

			// dev test mode
			const extraColumns = Util.testMode() ? [{
				maxLength: "2rem",
				name: "NodeKey",
				"sap:gantt_order": "2",
				"sap:gantt_visible": "true",
				"sap:label": "-",
				type: "Edm.String"
			}] : undefined;

			const columnSettings = {
				sMetaTable: "NOVECO.UI5_PMWB_SRV.ProjectNode",
				sColumnDataPath: "ganttColumns",
				oTable: this.byId("GanttProjectTable"),
				bSaveLayout: true,
				that: this,
				dataModel: this.getOwnerComponent().getModel("mainModel"),
				extraColumns,
				labelReplace: {
					"Identification": Util.getLabelFromMetadata("ProjId", "NOVECO.UI5_PMWB_SRV.ProjectNode"),
				}
			};

			chartUtil.setTableColumns(columnSettings);

		},

		testFunction: function () { },

		onExit: function () {
			console.log("onGanttExit");

			sap.ui.getCore().getEventBus().unsubscribe("gantt", "Init", this.initGantt, this);
			sap.ui.getCore().getEventBus().unsubscribe("Main", "EditToggle", this.editToggle, this);
			sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onCancelGantt, this);
			sap.ui.getCore().getEventBus().unsubscribe("Plfaz", "datePicker", this.datePickerChange, this);
			sap.ui.getCore().getEventBus().unsubscribe("Plsez", "datePicker", this.datePickerChange, this);
			sap.ui.getCore().getEventBus().unsubscribe("gantt", "schedType", this.schedTypeChange, this);
			sap.ui.getCore().getEventBus().unsubscribe("gantt", "inputDuration", this.inputDurationChange, this);
			sap.ui.getCore().getEventBus().unsubscribe("menu", "PersoRestoreGantt", this.appMenuButtons, this);
			sap.ui.getCore().getEventBus().unsubscribe("menu", "PersoGantt", this.appMenuButtons, this);
			sap.ui.getCore().getEventBus().unsubscribe("menu", "expendTree", this.appMenuButtons, this);
			sap.ui.getCore().getEventBus().unsubscribe("gantt", "navigateById", this.onExtLinkPress, this);
			sap.ui.getCore().getEventBus().unsubscribe("gantt", "refreshTree", this.checkAllocations, this);
			sap.ui.getCore().getEventBus().unsubscribe("gantt", "highlightRows", this.highlightRows, this);
			sap.ui.getCore().getEventBus().unsubscribe("menu", "ganttSchedule", this.menuReschedule, this);
			sap.ui.getCore().getEventBus().unsubscribe("gantt", "selectRow", this.utilizationAllocateDeallocate, this);

			this.onCancelGantt();
		},

		highlightRows: function (a, b, Rows) {
			this._oModel.setProperty("/treeRequirements", Rows);
		},

		onCancelGantt: function () {
			Util.resetModel(this._oModel, ["edit", "ganttColumns"]);
			this._uiModel.setProperty("/ganttSettings/warnings", false);
			const oTableGantt = this.getView().byId("GanttProject");
			oTableGantt.destroySimpleAdhocLines();
			this.onKpiToggle(false);

			this.resetResourceView();
			this._resLoaded(false);
			this._capLoaded(false);
		},

		getFragStatus: function () {
			const hash = this.oRouter().getHashChanger().getHash();
			const navigation = hash === "project" || hash === "ganttApp";
			return {
				cap: navigation && this.byId("idCapacityBtn").getPressed(),
				res: navigation && this.byId("idResourceBtn").getPressed()
			};
		},

		resetResourceView: function () {

			this.onResourceView();
			this.onCapacityView();

			this.byId("idResourceBtn").setPressed(false);
			this.byId("idCapacityBtn").setPressed(false);
			this._oModel.setProperty("/treeRequirements", []);

			if (this._utilController) {
				this._utilController.destroy();
				this._utilController = null;
			}

			if (this._capController) {
				this._capController.destroy();
				this._capController = null;
			}

			if (this._infoFragment) {
				this._infoFragment.destroy();
				this._infoFragment = null;
			}
		},

		utilizationAllocateDeallocate: function (a, b, context) {
			const status = this.getFragStatus();
			if (status.res) {
				this._utilController.selectRow(context);
			}
			if (status.cap) {
				this._capController.selectRow(context);
			}
		},

		_onRouteMatched: function (oEvent) {

			this.onPageNavigation();
			this.resetResourceView();

			const oTableGantt = this.byId("GanttProject");
			oTableGantt.redraw();
			oTableGantt.setSelectionPanelSize("30%");

			this._firstLoad = true;
			this._init = true;
			this._uiModel.setProperty("/ui/sideCurrent", "gantt");
			this._uiModel.setProperty("/ganttSettings/milestonesVisible", this._uiModel.oData.toolBar.milestoneTab);

			Util.backEndFunction({
				action: "ROUTING_TARGET",
				name: "",
				value: "PROJ_GANTT"
			});

			this.onGanttOpen(this._treeModel);

		},

		attachEvents: function () {

			const oGanttChart = this.byId("GanttProject");
			const oTableGantt = oGanttChart.getTable();

			const oToolbar = this.byId("ganttToolbar");
			const oRouter = sap.ui.core.UIComponent.getRouterFor(this);

			oToolbar.attachZoomStopChange((oEvent) => {
				if (this._capFragment) { chartUtil.syncHorizon(this._capFragment); }
				else if (this._resFragment) { chartUtil.syncHorizon(this._resFragment); }

				const oTable = this.byId("GanttProject").getTable();
				const index = oTable.getSelectedIndex();
				const start = oTable.getContextByIndex(index).getObject().mainBody[0].StartDate;
				const finish = oTable.getContextByIndex(index).getObject().mainBody[0].FinishDate;
				chartUtil.setVisibleHorison(this.byId("GanttProject"), start, finish);

				this.kpiFragmentUpdate();

			});

			// disable text select
			oTableGantt.bAllowTextSelection = false;
			oRouter.getRoute("projectGantt").attachPatternMatched(this._onRouteMatched, this);
			oRouter.getRoute("ganttAPP").attachPatternMatched(this._onRouteMatched, this);

			oGanttChart.attachShapeMouseEnter((event) => {
				const shape = event.getParameter("shape");
				if (!this._isDrag && !shape.getSelected() && shape.getSelectable()) {
					shape.setSelected(true);
				}
			});

			oGanttChart.attachDragStart(function (event) {
				this._isDrag = true;
				this.addStyleClass("hideSelect");
			});

			oGanttChart.attachBrowserEvent("mouseup", function (event) {
				if (this._isDrag) {
					this._isDrag = false;
					this.removeStyleClass("hideSelect");
				}
			});

			oGanttChart.attachShapePress(event => {
				const shape = event.getParameter("shape");
				if (!shape) { return; }

				const shapeData = shape.getBindingContext().getObject();
				this._oModel.setProperty("/elementDetail", shapeData);
				const shapeName = shape.getShapeId();
				const type = this._resourseType(shapeName);
				if (type && shape.mProperties.src !== "") {
					event.preventDefault();

					if (!this._oDialog) {
						Fragment.load({
							name: "com.noveco.pmwb.view.f.ganttAllocationDetails",
							controller: this
						}).then(function (oDialog) {

							oDialog.setBusy(true);
							oDialog.setBusyIndicatorDelay(50);

							this._oDialog = oDialog;
							this._oDialog.setModel(this._oModel);
							this._oDialog.setModel(this._uiModel, "header");

							sap.ui.getCore().byId("idAllocationTable").setFixedColumnCount(type === "C" ? 4 : 5);
							try {
								dynTable.loadTable({
									type: type === "C" ? "REPORT_CAP_USED" : "REPORT_RES_USED",
									parameter: shapeData.Objnr + ", ," + shapeData.Type,
									rowPath: "/Allocations",
									hideEmptyFields: true,
									no_chart: true,
									userTemplate: function (sName, fType) {
										return this.allocUserTemplate(sName, fType);
									}.bind(this)
								}, sap.ui.getCore().byId("idAllocationTable"), this)
									.then(function (dynData) {
										oDialog.setBusy(false);
										if (type === "C") { return; }
										this.getOwnerComponent().getModel("mainModel").callFunction("/actionResPlan", {
											urlParameters: {
												action: "res_dyn_table",
												parameters: "RES_TREE_ALLOCATION"
											},
											success: function (oData) {

												const RES_TREE_ALLOCATION = JSON.parse(oData.actionResPlan.jsonString1);

												dynData.tableRows.forEach((row) => {
													const data = RES_TREE_ALLOCATION.find(x => x.NAME === row.NAME);
													row.bkgColorOverAllocated = data.AVAIL_BY_PERIOD.reduce((acc, alloc) => {
														const LABEL = alloc.ALLOCATED_HRS ? alloc.AVAILABLE_HRS - alloc.ALLOCATED_HRS : alloc.AVAILABLE_HRS;
														if (LABEL < 0 && row[alloc.BUPER]) {
															acc.push(alloc.BUPER);
														}
														return acc;
													}, []);
												});

												this._oModel.setProperty("/dynData", dynData);

											}.bind(this)
										});

									}.bind(this),
										function () {
											oDialog.setBusy(false);
										});
							} catch (error) {
								oDialog.setBusy(false);
							}
							this._oDialog.open();
						}.bind(this));
					}

				} else {

					const index = event.getParameter("shape").getParent().getParent().getIndex();
					this.byId("GanttProjectTable").setSelectedIndex(index);
					event.preventDefault();
				}

			});

			oGanttChart.attachShapeDoubleClick((event) => {
				const shape = event.getParameter("shape");
				if (!shape) { return; }
				const shapeName = shape.getShapeId();
				const type = this._resourseType(shapeName);
				if (type) {
					return; // no double click on allocation icon
				}

				const index = event.getParameter("shape").getParent().getParent().getIndex();
				oTableGantt.setSelectedIndex(index);
				event.preventDefault();

				const shapeData = shape.getBindingContext().getObject();
				if (shapeData.Type === "ML") { this.ganttMilestineDialog(shapeData); }
				else { this.ganttIntervalSettingsDialog(shapeData); }

			});

			oTableGantt.attachBrowserEvent("keydown", function (event) {
				Util.mapEnterToF2(event);
			});

			oTableGantt.attachBrowserEvent("dblclick", (event) => {
				const rowIndex = oTableGantt.getSelectedIndex();
				const data = oTableGantt.getContextByIndex(rowIndex).getObject();
				if (data.Type === "ML") {
					this.ganttMilestineDialog(data);
				} else {
					this.ganttIntervalSettingsDialog(data);
				}
			});

		},

		_resourseType: function (shapeId) {
			let type;
			if (shapeId.includes("resource")) {
				type = "R";
			} else if (shapeId.includes("capacity")) {
				type = "C";
			}
			return type;
		},

		allocUserTemplate: function (sName, fType) {

			const cell = function (topText, bottomText, Style) {
				const oVbox = new sap.m.VBox({
					items: [topText, bottomText]
				}).addStyleClass(Style);
				return oVbox;
			};

			const cellClass = function (fld) {
				if (fld === "RES_RATE") { return "vBoxProject"; }
				else if (fld === "RATE") { return "vBoxPerson"; }
				else { return "vBoxNeutral"; }
			};

			switch (sName) {
				case "PERSON_NAME":

					return cell(new sap.m.Label({
						text: {
							path: sName,
							type: new sap.ui.model.type.String(),
						},
						design: "Bold",
						wrapping: false,
					}),
						new sap.m.Text({
							text: {
								path: "RES_NAME",
								type: new sap.ui.model.type.String()
							},
							wrapping: false,
						}).addStyleClass("subText"), "vBoxPerson"
					);
				case "ARBPL":
				case "ARBPL_NAME":
					return new sap.m.Label({
						text: {
							path: sName,
							type: new sap.ui.model.type.String(),
						},
						// design: "Bold",
						wrapping: false,
					});
				case "IDENTIFICATION":
				case "PROJ_ID":
					return cell(new sap.m.Label({
						text: {
							path: sName,
							type: new sap.ui.model.type.String(),
						},
						design: "Bold",
						wrapping: false,
					}),
						new sap.m.Text({
							text: {
								path: "DESCRIPTION",
								type: new sap.ui.model.type.String(),
							},
							wrapping: false,
						}).addStyleClass("subText"), "vBoxProject"
					);

				case "RES_RATE":
				case "RATE":
					return new sap.m.Text({
						text: {
							path: sName,
							type: new sap.ui.model.type.String(),
							formatter: function (value) {
								return parseFloat(value).toFixed(1);
							},
						},
					});

				default:
					return new Text({
						text: {
							parts: [{
								path: sName
							},
								fType,
							],
							formatter: function (value, valueType) {

								if (valueType === "I" || typeof value === "number") {
									const oFormat = sap.ui.core.format.NumberFormat.getFloatInstance({
										groupingEnabled: true,
										groupingSeparator: ",",
										minFractionDigits: 0,
										maxFractionDigits: 0,
										preserveDecimals: false
									});
									return oFormat.format(parseFloat(value));
								} else { return value; }
							},
						},
						rowHeight: "51px",
						backgroundColor: {
							parts: [{
								path: sName
							}, {
								path: "bkgColorOverAllocated"
							}],
							formatter: function (sValue, bkgColor) {
								if (sName === "TOTAL") { return ""; }
								if (sValue && sValue !== 0 && bkgColor && bkgColor.find(x => x === sName)) { return constParam.colorModel().ganttOverAllocated; }
								return "";
							}
						},
						textAlign: fType === "I" ? "End" : "Begin"
					}).addStyleClass(cellClass(sName));

			}

		},

		ganttMilestineDialog: function (shapeData) {

			this.loadFragment("com.noveco.pmwb.view.f.milestoneSettings", function (oPopover) {
				this._oDialog = oPopover;
				this.getView().addDependent(this._oDialog);

				const metaColumns = Util.metadataColumns("NOVECO.UI5_PMWB_SRV.Milestone", this);
				const milestoneRow = this._oModel.oData.milestone.find(x => ("MLST" + x.MlstZaehl) === shapeData.Objnr);
				const columns = Util.getTableColumns("MLST");
				const mltDetails = columns
					.filter(col => col.Visible !== "X")
					.map(col => {

						const metaValue = metaColumns.find(x => x.name === col.ColumnName);
						let isDate, isConverted;

						if (metaValue.type === "Edm.DateTime") {
							isDate = milestoneRow[col.ColumnName] ? milestoneRow[col.ColumnName].toDateString() :
								"-";
						}
						if (metaValue.label === "Milestone no.") {
							isConverted = parseInt(milestoneRow[col.ColumnName], 10).toString();
						}
						const row = {
							description: metaValue.label,
							value: isDate || isConverted || milestoneRow[col.ColumnName]
						};
						return row;
					});
				this._oModel.setProperty("/mltDetails", []);
				this._oModel.setProperty("/mltDetails", mltDetails);
				this._oDialog.setModel(this._oModel);
				this._oDialog.setModel(this._uiModel, "header");
				this._oDialog.setModel(this.getOwnerComponent().getModel("textModel"), "textModel");
				this._oDialog.open();

			}.bind(this));
		},

		ganttIntervalSettingsDialog: function (shapeData) {
			shapeData.kpiTab = shapeData.Type === "NV" ? true : false;
			shapeData.kpiPanel = shapeData.Type === "PD" || shapeData.Type === "PR" ? true : false;

			if (shapeData.kpiTab) {
				shapeData.height = "600px";
				shapeData.panelHeight = "600px";
			} else if (shapeData.kpiPanel) {
				shapeData.height = "465px";
				shapeData.panelHeight = "246px";
			} else {
				shapeData.height = "246px";
				shapeData.panelHeight = "246px";
			}

			this._oModel.setProperty("/elementDetail", shapeData);
			this.loadFragment("com.noveco.pmwb.view.f.ganttIntervalSettings", (oDialog) => {
				this._oDialog = oDialog;
				this._oDialog.setModel(this._oModel);
				this._oDialog.setModel(this.getOwnerComponent().getModel("mainModel"), "mainModel");
				this._oDialog.setModel(this.getOwnerComponent().getModel("i18n"), "i18n");
				this._oDialog.setModel(this.getOwnerComponent().getModel("textModel"), "textModel");
				this._oDialog.setModel(this._uiModel, "header");

				const sDate = sap.ui.getCore().byId("idStartDate"),
					fDate = sap.ui.getCore().byId("idFinishDate");

				sDate.setValue(Util.dateToAbap(shapeData.Ntanf));
				fDate.setValue(Util.dateToAbap(shapeData.Ntend));

				this._oModel.setProperty("/formRelations", this._oModel.oData.Relations
					.filter(x => x.Source === shapeData.Objnr || x.Destination === shapeData.Objnr)
					.map(row => {
						row.icon = row.Destination === shapeData.Objnr ? "sap-icon://cause" : "sap-icon://action";
						row.color = row.Destination === shapeData.Objnr ? "aliceblue" : "floralwhite";
						row.neibour = row.Destination === shapeData.Objnr ? row.Source : row.Destination;
						const neibour = this._oModel.oData.gantt_rows.find(x => x.Objnr === row.neibour);
						row.Plfaz = neibour.Plfaz;
						row.Plsez = neibour.Plsez;
						return row;
					}));

				this._oDialog.addCustomData(new sap.ui.core.CustomData({
					key: "IntUpdate",
					value: shapeData.Objnr
				}));

				this._oDialog.open();
			});
		},

		fnIsNV: function (sType) {
			return sType === "NV";
		},

		fnIsNVorNP: function (sType) {
			return sType === "NV" || sType === "NP";
		},

		loadFragment: function (name, action) {

			if (this._oDialog) { this.closeFragment(); }
			Fragment.load({
				name: name,
				controller: this
			}).then(action);

		},

		closeFragment: function (oEvent) {
			const callBtn = oEvent ? oEvent.getSource().data("btn") : "";
			const oModel = this.getOwnerComponent().getModel("mainModel");

			if (callBtn === "Interval") {
				oModel.callFunction("/actionConstraints", {
					method: "GET",
					urlParameters: {
						Action: "update_constraints",
						Parameters: JSON.stringify({
							einse: this._oModel.oData.elementDetail.Einse,
							einsa: this._oModel.oData.elementDetail.Einsa,
							ntanf: this._oModel.oData.elementDetail.Ntanf ? chartUtil.dateToAbap(this._oModel.oData.elementDetail.Ntanf) : this._oModel.oData
								.elementDetail.Ntanf,
							ntend: this._oModel.oData.elementDetail.Ntend ? chartUtil.dateToAbap(this._oModel.oData.elementDetail.Ntend) : this._oModel.oData
								.elementDetail.Ntend,
							objnr: this._oModel.oData.elementDetail.Objnr,
						})
					},
					success: (oData) => {
						if (oData.actionConstraints.boolean || this.isIntervalDirty) {
							this.isIntervalDirty = false;
							this.fnReschedule(this._uiModel.oData.ganttSettings.resNoGaps);
						}
					}
				});
			}
			this.onCloseDialog();
		},

		onClearConstraints: function (oEvent) {
			const btnId = oEvent.getParameter("id");
			if (btnId === "idClearStart") {
				this._oModel.setProperty("/elementDetail/Einsa", "");
				this._oModel.setProperty("/elementDetail/Ntanf", null);
			} else {
				this._oModel.setProperty("/elementDetail/Einse", "");
				this._oModel.setProperty("/elementDetail/Ntend", null);
			}
		},

		onSelectChange: function (oEvent) {
			const parameters = {};

			parameters.Einsa = this._oModel.oData.elementDetail.Einsa;
			parameters.Ntanf = Util.dateToAbap(this._oModel.oData.elementDetail.Ntanf);
			parameters.Einse = this._oModel.oData.elementDetail.Einse;
			parameters.Ntend = Util.dateToAbap(this._oModel.oData.elementDetail.Ntend);

			switch (oEvent.getParameter("id")) {
				case "idStartType":
					parameters.Einsa = oEvent.getParameter("selectedItem").getKey();
					if (!parameters.Ntanf) {
						parameters.Ntanf = Util.dateToAbap(this._oModel.oData.elementDetail.StartDate);
						this._oModel.setProperty("/elementDetail/Ntanf", this._oModel.oData.elementDetail.StartDate);
					}
					break;
				case "idStartDate":
					if (this._oModel.oData.elementDetail.Einsa === "") {
						return;
					}
					parameters.Ntanf = Util.dateToAbap(oEvent.getSource().getDateValue());
					this._oModel.setProperty("/elementDetail/Ntanf", oEvent.getSource().getProperty("dateValue"));
					break;
				case "idFinishType":
					parameters.Einse = oEvent.getParameter("selectedItem").getKey();
					if (!parameters.Ntend) {
						parameters.Ntend = Util.dateToAbap(this._oModel.oData.elementDetail.FinishDate);
						this._oModel.setProperty("/elementDetail/Ntend", this._oModel.oData.elementDetail.FinishDate);
					}
					break;
				case "idFinishDate":
					if (this._oModel.oData.elementDetail.Einse === "") { return; }
					parameters.Ntend = Util.dateToAbap(oEvent.getSource().getDateValue());
					this._oModel.setProperty("/elementDetail/Ntend", oEvent.getSource().getProperty("dateValue"));
					break;
				default:
					return;
			}
			parameters.Objnr = this._oModel.oData.elementDetail.Objnr;
			this.isIntervalDirty = true;
			const oModel = this.getOwnerComponent().getModel("mainModel");
			oModel.callFunction("/actionConstraints", {
				method: "GET",
				urlParameters: {
					Action: "update_form",
					Parameters: JSON.stringify(parameters)
				},
				success: (oData) => {
					if (oData.actionConstraints.string.length) {
						const newDates = JSON.parse(oData.actionConstraints.string);
						this._oModel.setProperty("/elementDetail/StartDate", Format.abapTimestampToDate(newDates.startDate));
						this._oModel.setProperty("/elementDetail/FinishDate", Format.abapTimestampToDate(newDates.finishDate));

						this._oModel.setProperty("/elementDetail/Duration", newDates.duration);
						this._oModel.setProperty("/elementDetail/EarlyFinishDate", Format.abapTimestampToDate(newDates.earlyFinish));
						this._oModel.setProperty("/elementDetail/EarlyStartDate", Format.abapTimestampToDate(newDates.earlyStart));
						this._oModel.setProperty("/elementDetail/LatestFinishDate", Format.abapTimestampToDate(newDates.latestFinish));
						this._oModel.setProperty("/elementDetail/LatestStartDate", Format.abapTimestampToDate(newDates.latestStart));
					}
				}
			});
		},

		initGantt: function (c, e, d) {
			const hash = this.oRouter().getHashChanger().getHash();
			if (hash === "project" || hash === "ganttApp") {
				console.log("load from open");
				this._init = true;
				this._onRouteMatched();
			}
		},

		_checkTotalHorizonScope: function () {
			const oGantt = this.byId("GanttProject");

			const horizon = chartUtil.totalHorizonUpdate(oGantt, this._oModel.getProperty("/gantt_rows"), this._init);
			this._init = false;

			if (horizon) {
				const tHorizon = oGantt.getAxisTimeStrategy().getTotalHorizon(),
					startTime = tHorizon.getProperty("startTime"),
					endTime = tHorizon.getProperty("endTime");
				this.fetchCalendarData(this._oModel, startTime.slice(0, 8), endTime.slice(0, 8));
			}
		},

		lockChange: function (event) {

			const { Source, Destination, Interval, LockedInterval } = event.getSource().getBindingContext().getObject();
			const oModel = this.getOwnerComponent().getModel("mainModel");

			Util.setGlobalVar("GCL_SCREEN->LCL_CELEM->DIRTY", "X");
			this.getOwnerComponent().getModel("mainModel").update(
				`/ShedRelationsSet(Source='${Source}',Destination='${Destination}')`,
				{ Source, Destination, Interval, LockedInterval },
				{
					success: () => {
						Util.getProjHdr(oModel, this._uiModel);
					}
				});
		},

		fnConnectable: function (edit, { Type, noSchedule, Objnr }) {
			return edit && Type === "NV" && !noSchedule ? true : false;
		},

		fnLocalble: function (interval) {
			return +interval >= 0;
		},

		fnIntervalValidation: function (interval) {
			const value = interval.getSource().getValue();
			const regex = /^[-\d]\d*$/;
			if (!regex.test(value) && value !== "") {
				interval.getSource().setValue(value.slice(0, -1));
			}
		},

		fnIntervalChange: function (event) {
			const { Source, Destination, Interval, LockedInterval } = event.getSource().getBindingContext().getObject();
			const oModel = this.getOwnerComponent().getModel("mainModel");

			Util.setGlobalVar("GCL_SCREEN->LCL_CELEM->DIRTY", "X");
			oModel.callFunction("/actionGantt", {
				method: "GET",
				urlParameters: {
					Action: "interval_change",
					Parameters: JSON.stringify({
						destination: Destination,
						source: Source,
						Duration: +Interval,
						LockedInterval: LockedInterval,
						AutoReschedule: this._uiModel.oData.ganttSettings.autoReschedule,
						Nogap: this._uiModel.oData.ganttSettings.resNoGaps
					})
				},
				success: () => {
					this.getGanttData();
				},
			});

		},

		fnObjnrToDescr: function (sObjnr) {
			return this._oModel.oData.gantt_rows.find(x => x.Objnr === sObjnr)?.Description;
		},

		fnRelationFormat: function (relation) {
			return relation.replaceAll("Start", "S").replaceAll("To", "").replaceAll("Finish", "F");
		},

		fnObjnrToId: function (sObjnr) {
			return this._oModel.oData.gantt_rows.find(x => x.Objnr === sObjnr)?.ProjId;
			// return sObjnr;
		},

		onSettings: function (event) {
			this.loadFragment("com.noveco.pmwb.view.f.ganttSettings", function (oDialog) {
				this._oDialog = oDialog;
				this._oDialog.setModel(this.getView().getModel());
				this._oDialog.setModel(this._uiModel, "header");
				this._oDialog.setModel(this.getOwnerComponent().getModel("mainModel"), "mainModel");
				this._oDialog.open();
			}.bind(this));
		},

		onKpiToggle: function (reset) {
			this._showKpi.status = typeof reset === "boolean" ? false : !this._showKpi.status;
			if (this._showKpi.status) {
				this.byId("kpiMenuButton").setType(sap.m.ButtonType.Emphasized);
				this.byId("idGanttPeriodViewSplitter").setSize("30%");
				this.onKpiMenuAction("perViewChart");
			} else {
				if (this._infoFragment) {
					this._infoFragment.destroy();
					this._infoFragment = null;
				}
				this._showKpi.name = null;
				this._showKpi.type = null;
				this.byId("kpiMenuButton").setType(sap.m.ButtonType.Default);
				this.byId("idGanttPeriodViewSplitter").setSize("0%");
			}
		},

		onResourceView: function (oEvent) {

			if (oEvent?.getParameter("pressed")) {

				if (!this._utilController) { this._utilController = new utilizationViewController(this); }

				Fragment.load({
					id: "resChart",
					name: "com.noveco.pmwb.view.f.ganttResourcesViewChart",
					controller: this._utilController
				}).then(function (chart) {

					this._resFragment = chart;
					this._resFragment.setModel(this._oModel);
					this._resFragment.setModel(this._uiModel, "header");
					this.byId("ganttContainer").addGanttChart(this._resFragment);

					const oTable = this.byId("GanttProjectTable");
					const index = oTable.getSelectedIndex();
					const context = this.byId("GanttProjectTable").getContextByIndex(index);

					this._utilController.getData(context);

					return;
				}.bind(this));
				this.onCapacityView();
				this.byId("idCapacityBtn").setPressed(false);

			} else {

				if (this._resFragment) {
					this._oModel.setProperty("/treeRequirements", []);
					this._resFragment.destroy();
					this._resFragment = null;
					this.byId("idGanttPeriodViewSplitter").setSize("0%");
				}
			}
		},

		onCapacityView: function (oEvent) {

			if (oEvent?.getParameter("pressed")) {

				if (!this._capController) { this._capController = new capUtilizationView(this); }

				Fragment.load({
					id: "capChart",
					name: "com.noveco.pmwb.view.f.ganttCapacityViewChart",
					controller: this._capController
				}).then(function (chart) {

					this._capFragment = chart;
					this._capFragment.setModel(this._oModel);
					this._capFragment.setModel(this._uiModel, "header");
					this.byId("ganttContainer").addGanttChart(this._capFragment);

					const oTable = this.byId("GanttProjectTable");
					const index = oTable.getSelectedIndex();
					const context = this.byId("GanttProjectTable").getContextByIndex(index);
					this._capController.getData(context);
				}.bind(this));
				this.onResourceView();
				this.byId("idResourceBtn").setPressed(false);

			} else {

				if (this._capFragment) {
					this._oModel.setProperty("/treeRequirements", []);
					this._capFragment.destroy();
					this._capFragment = null;
					this.byId("idGanttPeriodViewSplitter").setSize("0%");
				}
			}
		},
		_zoomValueLabel: function (zoomLevel) {
			switch (zoomLevel) {
				case 0:
					return this.get18nText("C07");
				case 1:
					return this.get18nText("C05");
				default:
					return this.get18nText("C05");
			}
		},

		kpiFragmentUpdate: function () {
			if (this._infoFragment) {
				const zoomLevel = this.byId("ganttToolbar").getZoomLevel();
				const zoomValue = this._zoomValueLabel(zoomLevel);
				const name = this._key.includes("Cum") ? "GV_CUMM_GRAPH_PERIOD_TYPE" : "GV_GRAPH_PERIOD_TYPE";
				Util.setGlobalVar(name, zoomValue, null);

				if (this._key.includes("Tab")) { sap.ui.getCore().getEventBus().publish("ganttTree", "init_tab", this._showKpi); }
				else if (this._key.includes("Char")) { sap.ui.getCore().getEventBus().publish("ganttTree", "init_chart", this._showKpi); }
			}
		},

		onKpiMenuAction: function (oEvent) {

			const oPage = this.byId("idGanttXMLView").getContent()[0];
			this._key = typeof oEvent === "string" ? oEvent : oEvent.getParameter("item").getKey();
			this._showKpi.name = this._key;
			this._showKpi.type = "PERIOD_VIEW";

			if (this._infoFragment) {
				this._infoFragment.destroy();
				this._infoFragment = null;
			}

			const zoomLevel = this.byId("ganttToolbar").getZoomLevel();
			const zoomValue = this._zoomValueLabel(zoomLevel);
			const name = this._key.includes("Cum") ? "GV_CUMM_GRAPH_PERIOD_TYPE" : "GV_GRAPH_PERIOD_TYPE";

			Util.setGlobalVar(name, zoomValue, null);
			let eventType, fragmentName;
			switch (this._key) {
				case "perViewChartCum":
					this._showKpi.type = "CUM_BY_PERIOD";
				// fall through to "perViewChart"
				case "perViewChart":
					fragmentName = "com.noveco.pmwb.view.f.ganttKpi_PerViewChart";
					eventType = "init_chart";
					break;
				case "perViewTabCum":
					this._showKpi.type = "CUM_BY_PERIOD";
				// fall through to "perViewTab"
				case "perViewTab":
					fragmentName = "com.noveco.pmwb.view.f.ganttKpi_PerViewTab";
					eventType = "init_tab";
					break;
				default:
					this.byId("idGanttPeriodViewSplitter").setSize("0%");
					return;
			}

			this._infoFragment = sap.ui.xmlfragment(fragmentName);
			oPage.removeAllContent();
			oPage.insertContent(this._infoFragment);
			sap.ui.getCore().getEventBus().publish("ganttTree", eventType, this._showKpi);

			this._showKpi.status = true;
			this.byId("kpiMenuButton").setType(sap.m.ButtonType.Emphasized);
			this.byId("idGanttPeriodViewSplitter").setSize("30%");
		},

		testDate: function (date) {
			return date;
		},

		fnHideList: function (type) {
			return type === "NV";
		},

		fnIsCritPathVisible: function (isCritSet, isSetVisible) {
			return isCritSet && isSetVisible ? 2 : 0;
		},

		fnNetColor: function ({ Pufgs, Puffr, Type, noSchedule, FinConf }, isCriticalVisible) {
			const isCritical = +Pufgs === 0 && +Puffr === 0;
			if (noSchedule || FinConf) { return "#cccccc"; }
			else if (isCritical && isCriticalVisible && Type === "NV") { return "#FFB1B2"; } //'@sapUiChartPaletteSemanticBadLight3';
			else if (Type === "NV") { return "#4dc59d"; } //'@sapUiChartPaletteSequentialHue3Light1';
			else if (Type === "OR") { return "#6eaede"; }
			else { return "@sapUiChartPaletteSequentialHue3Light3"; }
		},

		editToggle: function (c, e, d) { },

		onBeforeRendering: function () {
			const oTableGantt = this.byId("GanttProject");
			oTableGantt.redraw();
			oTableGantt.setSelectionPanelSize("30%");
		},

		getKpi: function (element) {
			const row = this._oModel.oData.gantt_rows.find(x => x.Objnr === element.Objnr);

			element.CurrentBudget = row.CurrentBudget;
			element.Eac = row.Eac;
			element.CostActual = row.CostActualMe;
			element.Commitments = row.CommitmentsMe;
			element.Ctc = row.Ctc;
			element.PocPlan = row.PocPlan;
			element.PocActual = row.PocActual;
			element.Bcwp = row.Bcwp;
			element.Bcws = row.Bcws;
		},

		getTreeDataPath: function () {
			return this._oModel.oData.treePath.reduce((acc, row) => {
				return { ...acc, [row.Objnr]: row };
			}, {});
		},

		highlightAllocations: function (path, row) {
			const statusColor = (Over, Full) => {
				if (Over) { return "#ff0011"; } // red
				else if (!Full) { return "#ffbf00"; } // yellow
				return "#008cff";
			};
			const allocStatus = Util.isAlloc(row.AllocationType);
			const ganttElement = this._oModel.getProperty(path + "/mainBody/0");
			ganttElement.AllocExists = row.AllocExists;
			ganttElement.AllocationType = row.AllocationType;

			let over, full;
			if (allocStatus.res || allocStatus.cap) {
				over = Util.isAlloc(row.OverAllocated);
				full = Util.isAlloc(row.ResFullyAllocated);
			}
			if (allocStatus.res) {
				ganttElement.resAllocOAWarning = statusColor(over.res, full.res);
			}
			if (allocStatus.cap) {
				ganttElement.capAllocOAWarning = statusColor(over.cap, full.cap);
			}
			this._oModel.setProperty(path + "/mainBody/0", ganttElement);
		},

		checkAllocations: function (a, b, data) {
			const oModel = this.getOwnerComponent().getModel("mainModel");
			oModel.read("/ProjectNodeSet", {
				success: ({ results }) => {
					const pathMap = this._oModel.oData.treePath.reduce((acc, row) => {
						return { ...acc, [row.Objnr]: row };
					}, {});
					results.forEach((row) => {
						const treePath = pathMap[row.Objnr];
						if (treePath.mainBody?.length && (treePath.mainBody[0].AllocExists !== row.AllocExists || treePath.mainBody[0].AllocationType !== row.AllocationType)) {
							this.highlightAllocations(treePath.path, row);
						}
					});
				}
			});
		},

		getGanttData: async function () {
			const getData = (sEntitySet, sDataTable, callFunc) => {
				const oModel = this.getOwnerComponent().getModel("mainModel");
				return new Promise((resolve, reject) => {
					oModel.read(sEntitySet, {
						success: (oData) => {
							this._oModel.setProperty("/" + sDataTable, oData.results);
							resolve(callFunc);
						}
					});
				});
			};

			await Promise.all([
				getData("/ShedRelationsSet", "/Relations"),
				getData("/NetwActDataSet", "act_data"),
				getData("/MilestonesSet", "milestone"),
				getData("/DataProgressTotalsSet", "progress_total"),
				getData("/ProjectNodeSet", "gantt_rows")]);

			const milestone = this._oModel.oData.milestone.map(x => ({
				...x,
				LstActdt: null,
			}));
			const actDataGrouped = Util.groupBy(this._oModel.oData.act_data, "Objnr");
			const progressTotalGrouped = Util.groupBy(this._oModel.oData.progress_total, "Objnr");
			const ganttGroupedByParentId = Util.groupBy(this._oModel.oData.gantt_rows, "ParentId");

			const treeRows = this._oModel.oData.gantt_rows.map(row => {

				const convertDate = (oDate, bStart = true) => {
					if (bStart) {
						return oDate ? new Date(oDate.setHours(0, 0, 0)) : oDate;
					}
					return oDate ? new Date(oDate.setHours(23, 59, 59)) : oDate;
				};

				row.Plfaz = convertDate(row.Plfaz);
				row.Plsez = convertDate(row.Plsez, false);
				row.EarlyFinishDate = convertDate(row.EarlyFinishDate, false);
				row.EarlyStartDate = convertDate(row.EarlyStartDate);
				row.LatestFinishDate = convertDate(row.LatestFinishDate, false);
				row.LatestStartDate = convertDate(row.LatestStartDate);
				row.ActualFinishDate = convertDate(row.ActualFinishDate, false);
				row.ActualStartDate = convertDate(row.ActualStartDate);
				row.noSchedule = row.NoSchedule;

				row.elementText = row.Description;
				row.elTitle = row.ProjId + " " + row.Description;
				row.StartDate = row.Plfaz;
				row.FinishDate = row.Plsez;
				row.Title = row.ProjId;
				row.Duration = row.DurationScheduled;
				row.SchedTypeName = row.SchedType === "1" ? "Forward" : "Backwards";

				row.mainBody = [];
				row.Relations = this._oModel.oData.Relations.filter(x => x.Source === row.Objnr);
				row.Plfaz_datePicker = row.Plfaz;
				row.Plsez_datePicker = row.Plsez;

				const stated = row.ActualStartDate ? true : false;
				if (stated) {
					row.Status = +row.PocActual >= 100 ? this.get18nText("T97") : this.get18nText("labelTntInProgress");
				} else {
					const statusNotStarted = +row.PocActual === 0 ? this.get18nText("labelTntNotStarted") : null;
					const statusAbove = +row.PocActual >= 100 ? this.get18nText("T97") : null;
					const statusInProgress = this.get18nText("labelTntInProgress");
					row.Status = statusNotStarted || statusAbove || statusInProgress;
				}

				const act_data = actDataGrouped[row.Objnr]; //this._oModel.oData.act_data.find(x => x.Objnr === row.Objnr);
				row.SchedType = act_data ? act_data.SchedType : "";
				row.SchedEnd = act_data ? act_data.SchedEnd : "";
				row.Einsa = act_data ? act_data.Einsa : "";
				row.Einse = act_data ? act_data.Einse : "";
				row.Ntanf = act_data ? act_data.Ntanf : "";
				row.Ntend = act_data ? act_data.Ntend : "";

				const progress_data = progressTotalGrouped[row.Objnr]; //  this._oModel.oData.progress_total.find(x => x.Objnr === row.Objnr);
				row.PocPlan_tot = progress_data ? progress_data.PocPlan : 0;
				row.PocActual_tot = progress_data ? progress_data.PocActual : 0;

				const elementWarning = rowContext => {
					const oWarning = {
						status: false,
						reason: null,
					};
					if (rowContext.ActualStartDate || rowContext.ActualFinishDate) {
						return oWarning;
					}
					switch (rowContext.Type) {
						case "NV":
							oWarning.status = this._oModel.oData.Relations.find(x => x.Destination === rowContext.Objnr && x.Interval < 0) ? true :
								false;
							oWarning.reason = "Negative Interval";
							break;
						case "OR":
							const parent = ganttGroupedByParentId[rowContext]; // this._oModel.oData.gantt_rows.find(x => x.Id === rowContext.ParentId);

							if (parent && parent.Type !== "OR") {
								if (!rowContext.Plsez || !parent.Plsez || !parent.Plfaz || !rowContext.Plfaz) { oWarning.status = false; }
								else if (parent.SchedEnd.length > 0 && parent.Type === "NV") {
									oWarning.status = rowContext.Plsez.getTime() > parent.Plsez
										.getTime() ?
										true : false;
								}
								else { oWarning.status = rowContext.Plfaz.getTime() < parent.Plfaz.getTime() ? true : false; }
								oWarning.reason = "Not within Parent Duration";
							}
							break;
						default:
							oWarning.status = false;
					}
					return oWarning;
				};

				const warning = elementWarning(row);

				const milestoneRow = milestone.find(x => ("MLST" + x.MlstZaehl) === row.Objnr);

				const element = {
					Objnr: row.Objnr,
					Type: row.Type,
					StartDate: row.Plfaz || row.Plsez,
					FinishDate: row.Plsez || row.Plfaz,
					Title: row.ProjId,
					PlanAllowed: row.PlanAllowed ? 1 : 0,
					progressTitle: "",
					EarlyFinishDate: row.EarlyFinishDate,
					EarlyStartDate: row.EarlyStartDate,
					LatestFinishDate: row.LatestFinishDate,
					LatestStartDate: row.LatestStartDate,
					ActualFinishDate: row.ActualFinishDate,
					ActualStartDate: row.ActualStartDate,
					Duration: row.DurationScheduled,
					Pufgs: row.Type === "NV" ? row.Pufgs : null,
					Puffr: row.Type === "NV" ? row.Puffr : null,
					SchedTypeName: row.SchedType === "1" ? "Forward" : "Backwards",
					SchedType: row.SchedType,
					Warning: warning.status,
					WarningReason: warning.reason,
					WarningType: warning.type,
					AllocExists: row.AllocExists,
					noSchedule: row.NoSchedule,
					AllocationType: row.AllocationType,
					Einsa: row.Einsa,
					Einse: row.Einse,
					Ntanf: row.Ntanf,
					Ntend: row.Ntend,
					PartConf: row.PartConf,
					FinConf: row.FinConf,
					highlighted: 0,
					...row.Objnr.includes("ML") && milestoneRow ? {
						MilestoneDate: milestoneRow.Tedat,
						MilestonePOC: +milestoneRow.LstFertg,
						MilestoneDesc: milestoneRow.Ktext,
						MlstCompl: milestoneRow.MlstCompl === "@01@" ? 1 : 0,
						MlstOnTime: milestoneRow.MlstOnTime === "@AG@" ? false : true,
					} : {}
				};
				this.getKpi(element);

				// POC marker
				if (+row.PocActual !== 0) {
					if (row.Type === "PD" || row.Type === "PR" || row.Type === "NV") {
						element.progressFinish = new Date(row.Plfaz - -(row.Plsez - row.Plfaz) * (+row.PocActual / 100));
						element.progressFinishPercent = parseFloat(+row.PocActual / 100).toFixed(2);
					}
					element.progressTitle = +row.PocActual ? parseFloat(+row.PocActual).toFixed(1) : "";
				}

				// POC marker
				if (+row.PocPlan !== 0) {
					if (row.Type === "PD" || row.Type === "PR" || row.Type === "NV") {
						element.progressPlanFinish = new Date(row.Plfaz - -(row.Plsez - row.Plfaz) * (+row.PocPlan / 100));
						element.progressPlanFinishPercent = parseFloat(+row.PocPlan / 100).toFixed(2);
					}
					element.progressPlanTitle = +row.PocPlan ? parseFloat(+row.PocPlan).toFixed(1) : "";
				}

				// Duration Start / Finish
				if (row.ActualFinishDate && row.ActualStartDate) {
					element.DurationStart = row.ActualStartDate;
					element.DurationFinish = row.ActualFinishDate;
				} else if (!row.ActualFinishDate && row.ActualStartDate) {
					element.DurationStart = row.ActualStartDate;
					const today = new Date(new Date().setHours(0, 0, 0));
					element.DurationFinish = row.Plsez < today ? row.Plsez : today;
				}

				element.elementText = row.Type === "ML" ? "" : row.Description;
				element.elTitle = row.ProjId + " " + row.Description;

				// poc plan marker
				if (+row.PocPlan !== 0) {
					element.planMarkerDate = new Date(row.Plfaz - -(row.Plsez - row.Plfaz) * (+row.PocPlan / 100));
					element.planMarkerDatePercent = parseFloat(+row.PocPlan / 100).toFixed(2);
				} else {
					element.planMarkerDate = row.Plfaz;
					element.planMarkerDatePercent = 0;
				}

				if ((element.StartDate && element.FinishDate) || milestoneRow) {
					row.mainBody.push(element);
				}
				return row;
			});
			if (this._oDialog?.data("IntUpdate")) {
				const objnr = this._oDialog.data("IntUpdate");

				const shapeData = treeRows.find(x => x.Objnr === objnr);
				shapeData.kpiTab = shapeData.Type === "NV" ? true : false;
				shapeData.kpiPanel = shapeData.Type === "PD" || shapeData.Type === "PR" ? true : false;

				if (shapeData.kpiTab) {
					shapeData.height = "590px";
					shapeData.panelHeight = "590px";
				} else if (shapeData.kpiPanel) {
					shapeData.height = "465px";
					shapeData.panelHeight = "246px";
				} else {
					shapeData.height = "246px";
					shapeData.panelHeight = "246px";
				}

				this._oModel.setProperty("/elementDetail", shapeData);
			}
			const treeData = Util.buildTree(treeRows, "Id", "ParentId", 0);

			this._oModel.setProperty("/treePath", Util.getChildren(treeData, "/rows/nodes/0"));
			this._oModel.setProperty("/rows", treeData, false);

			this._checkTotalHorizonScope();
			Util.getProjHdr(this._mainModel, this._uiModel);

			srvMessages.hide();
			this.setBusyOff();

			this.getWarnings();
			const pathMap = this._oModel.oData.treePath.reduce((acc, row) => {
				return { ...acc, [row.Objnr]: row };
			}, {});

			this._oModel.oData.gantt_rows.forEach((row) => {
				const treePath = pathMap[row.Objnr];
				if (treePath.mainBody?.length && (row.AllocExists || +row.AllocationType)) {
					this.highlightAllocations(treePath.path, row);
				}
			});
			const status = this.getFragStatus();
			if (this._utilController && status.res) { this._utilController.pressButton(true); }
			if (this._capController && status.cap) { this._capController.pressButton(true); }
		},

		getWarnings: function () {

			const oWarnings = this._oModel.oData.gantt_rows.filter(x => x.mainBody[0]?.Warning).map(x => ({
				Type: constParam.treeIcon(x.mainBody[0].Type),
				Color: constParam.treeIconColor(x.mainBody[0].Type),
				WarningType: x.mainBody[0].WarningType,
				Title: x.mainBody[0].Title,
				Text: x.mainBody[0].elementText,
				Reason: x.mainBody[0].WarningReason,
				Objnr: x.mainBody[0].Objnr,
				ProjId: x.ProjId
			}));
			this._oModel.setProperty("/warnings", oWarnings);
			this._uiModel.setProperty("/ganttSettings/warnings", !!oWarnings.length);

		},

		createAdhocLines: function () { },

		onWarning: function () {

			// create popover
			const fragment = sap.ui.require("sap/ui/core/Fragment");
			if (this._oDialog) {
				this._oDialog.destroy();
				this._oDialog = null;
			}

			fragment.load({
				id: "warningPopover",
				name: "com.noveco.pmwb.view.f.ganttWarnings",
				controller: this
			}).then(function (oDialog) {

				oDialog.getContent()[0].attachSelectionChange(function (oEvent) {

					this.treeNavigate(oEvent.getParameter("listItem").getBindingContext().getObject().ProjId);
					this.onCloseDialog();
				}.bind(this));

				this._oDialog = oDialog;
				this.getView().addDependent(this._oDialog);
				this._oDialog.open();

			}.bind(this));

		},

		onExtLinkPress: function (a, b, oEvent) {

			this._extLinkPress = true;
			this.treeNavigate(oEvent.getSource().getBindingContext().getObject().ProjId);

			const status = this.getFragStatus();
			if (this._utilController && status.res) { this._utilController._resNameSave = oEvent.getSource().getBindingContext().getObject().RES_NAME; }
			if (this._capController && status.cap) { this._capController._wrkCentreSave = oEvent.getSource().getBindingContext().getObject().ARBPL; }

		},

		onLinkPress: function (oEvent) {
			this.treeNavigate(oEvent.getSource().getBindingContext().getObject().ProjId);
			const oArg = {
				oTree: this.byId("GanttProjectTable"),
				field: "Objnr",
				navKey: oEvent.getSource().getBindingContext().getObject().neibour,
				dataPath: "gantt_rows"
			};

			Util.navigateTree(oArg);

			this.onCloseDialog();
		},

		onCloseDialog: function (oEvent) {
			this._oDialog.close();
			this._oDialog.destroy();
			this._oDialog = null;
		},

		closeElementDialog: function () {
			this.onCloseDialog();
		},

		treeNavigate: function (sProjId) {
			Util.navigateTreeByPosid(sProjId, this.byId("GanttProjectTable"), "gantt_rows");
		},

		onGanttOpen: async function (d) {
			this._showKpi.status = false;

			if (!d.getProperty("/rows")) { return; } // not loaded

			const oTableGantt = this.byId("GanttProject");

			if (!this._oModel.getProperty("/rows")) {
				this._oModel.setProperty("/rows", d.getProperty("/rows"));
			}

			this.onKpiToggle(true);
			chartUtil.resetChart(oTableGantt);

			srvMessages.show("Loading ...");
			this.setBusyOn();
			Util.backEndFunction({
				action: "OPEN_GANTT",
				name: "",
				value: "X"
			}, await this.getGanttData());

			this.byId("GanttProjectTable").setSelectedIndex(0);
			this.byId("GanttProjectTable").setFirstVisibleRow(0);

			const firstNetworkHeader = d.getProperty("/oData").find(row => row.Type === "NP");
			this._uiModel.setProperty("/ganttSettings/earlyStart", firstNetworkHeader.SchedType === "1");
		},

		// onTest: function (data) {
		// 	console.log(data);
		// },

		onProjBuilder: function () {
			const UrlString = Util.getHostUrl() + Util.getProjectId() + ";L_CTRL-LOW=" + "PROJ_BUILDER";
			sap.m.URLHelper.redirect(UrlString, true);
		},

		onGanttRowSelectionChange: function (oEvent) {
			const userInteration = oEvent.getParameter("userInteraction");
			const isUserClickFix = oEvent.getParameter("rowIndices").length !== 0;
			if (!isUserClickFix && !this._extLinkPress) { return; }
			this._extLinkPress = false;

			if (oEvent.getParameter("rowIndex") === -1 || this._repeatClick) {
				this._repeatClick = false;
				return;
			}

			if (oEvent.getSource().getSelectedIndex() === -1) {
				this._repeatClick = true;
				oEvent.getSource().setSelectedIndex(oEvent.getParameter("rowIndex"));
				return;
			}

			const sProjId = oEvent.getParameters().rowContext.getProperty("ProjId");
			const sObjnr = oEvent.getParameters().rowContext.getProperty("Objnr");
			const path = oEvent.getParameter("rowContext").getPath();
			const oUrlParameters = {
				ProjectId: sProjId,
				Objnr: sObjnr
			};

			this.ganttRowEvent = oEvent.getParameter("rowContext");
			const oModel = this.getOwnerComponent().getModel("mainModel");

			if (this._firstLoad) {
				this._firstLoad = false;
			} else if (oEvent.getParameters().rowContext.getObject().mainBody[0] && userInteration) {
				const obj = oEvent.getParameters().rowContext.getObject().mainBody[0];
				chartUtil.setVisibleHorison(this.byId("GanttProject"), obj.Type === "ML" ? obj.MilestoneDate : obj.StartDate, obj.Type === "ML" ?
					obj.MilestoneDate : obj.FinishDate);
			}
			// find parents and children

			this._oModel.getProperty("/treePath").forEach(x => {
				if (this._oModel.getProperty(x.path + "/mainBody/0/highlighted") === 1) {
					this._oModel.setProperty(x.path + "/mainBody/0/highlighted", 0, false);
				}
			});
			if (oEvent.getParameters().rowContext.getProperty("Type") === "NV") {
				const parent = this._oModel.oData.Relations.filter(x => x.Destination === sObjnr).map(x => x.Source);
				const children = this._oModel.oData.Relations.filter(x => x.Source === sObjnr).map(x => x.Destination);
				const treePath = this._oModel.getProperty("/treePath").filter(x => [...parent, sObjnr, ...children].includes(x.Objnr)).map(x => x.path);
				treePath.forEach(x => {
					this._oModel.setProperty(x + "/mainBody/0/highlighted", 1);
				});
			}
			//

			oModel.callFunction(
				"/navigate", {
				method: "GET",
				urlParameters: oUrlParameters,
				success: (oData) => {

					if (this._showKpi.status) { sap.ui.getCore().getEventBus().publish("ganttTree", "RowSelected", this._showKpi); }

					const status = this.getFragStatus();
					if (this._utilController && status.res) {
						this._utilController.projectRowSelected(oUrlParameters.Objnr, this._utilController._resNameSave, path);
						this._resname = undefined;
					}
					if (this._capController && status.cap) {
						this._capController.projectRowSelected(oUrlParameters.Objnr, this._capController._wrkCentreSave, path);
						this._wrkCentre = undefined;
					}
				},
			});

		},

		onGanttBarChartView: function (e) {

			const btn = this.byId("idBtnChartView");

			if (!this.byId("idGanttPeriodView")) { return; }
			if (btn.getPressed()) { this.byId("idGanttPeriodViewSplitter").setSize("30%"); }
			else { this.byId("idGanttPeriodViewSplitter").setSize("0%"); }
		},

		onChangeMode: function (event) {
			const iconResources = "sap-icon://company-view";
			const iconPlanning = "sap-icon://business-objects-experience";
			const mode = this._oModel.getProperty("/ui/ganttType");
			if (mode === "project") {
				this.byId("idChangeMode").setIcon(iconPlanning);
				this._oModel.oData.ui.ganttType = "simulation";
				this.setGanttSimulation();
			} else if (mode === "simulation") {
				this.byId("idChangeMode").setIcon(iconResources);
				this._oModel.oData.ui.ganttType = "project";
				this.setGanttProject();
			}
		},
		onGanttBarChartResources: function (event) {
			if (event.getParameter("pressed")) {
				this.setGanntUtilization();
			} else {
				this.setGanttProject();
			}
		},
		setGanttInstance: function (sId) { },

		setGanttProject: function () {
			this.byId("idGanttPeriodViewSplitter").setSize("30%");
		},

		onGanttExpandAll: function () {
			// oEvent.getSource().data().persoId
			const oTable = this.byId("GanttProjectTable");
			const selIndex = oTable.getSelectedIndex();
			if (selIndex !== -1) { Util.expandFromNode(oTable.getSelectedIndex(), oTable); }
		},
		onGanttCollapseAll: function () {
			const oTable = this.byId("GanttProjectTable");
			const selIndex = oTable.getSelectedIndex();
			if (selIndex !== -1) { oTable.collapse(selIndex); }
		},

		fnMilestonesTooltip: function (objnr) {
			const milestone = this._oModel.oData.milestone;
			const mlst = milestone.find(x => ("MLST" + x.MlstZaehl) === objnr);

			const status = mlst && mlst.MlstCompl === "@01@" ? "Complete" : "Not Complete";

			try {
				return mlst ? "Description:\t" + mlst.Ktext + "\nStatus:\t\t" + status + "\nSched.date:\t" + mlst.Tedat.toDateString() + "\nPOC:\t" + +mlst.LstFertg + "%" : null;
			} catch (error) {
				console.log("autoMinError");
				return null;
			}
		},

		fnWarning: function (warning) {
			return warning ? "sap-icon://alert" : "";
		},

		fnWarningXBias: function (alloc) {
			const icons = Util.isAlloc(alloc);
			if (icons.res && icons.alloc) {
				return -90;
			}
			return icons.res || icons.alloc ? -75 : -50;
		},

		fnCapXBias: function (alloc) {
			return Util.isAlloc(alloc).res ? -75 : -50;
		},

		fnAllocations: function (alloc) {
			return Util.isAlloc(alloc).res ? "sap-icon://employee" : "";
		},

		fnAllocationsCap: function (alloc) {
			return Util.isAlloc(alloc).cap ? "sap-icon://extra/capacity" : "";
		},

		fnAllocatedText: function (sText) {
			return sText.length > 0 ? sText + "%" : sText;
		},

		fnTimeConverter: function (sTimestamp) {
			return new Format.abapTimestampToDate(sTimestamp);
		},

		fnTextTimeConverter: function (sTimeStart, sTimeFinish) {
			return new Format.abapTimestampToDate(new Date(sTimeStart - -((sTimeFinish - sTimeStart) / 2)));
		},

		fnToolTip: function (sObjnr, sTime, fTime) {
			if (sTime && fTime) { return sObjnr + ": (" + sTime.toDateString() + " - " + fTime.toDateString() + ")"; }
			else { return sObjnr; }
		},

		onPress: function (event) {
			if (event.getSource().data("action") === "NOGAP") { this.fnReschedule(true); }
			else { this.fnReschedule(false); }
		},

		menuReschedule: function (a, b, c) {
			this.fnReschedule(c);
		},

		fnReschedule: function (noGapParam) {
			const noGap = typeof (noGapParam) === "object" ? this._uiModel.oData.ganttSettings.resNoGaps : noGapParam;
			this._extLinkPress = true;
			this._sIndex = this._sIndex ? this._sIndex : this.byId("GanttProjectTable").getSelectedIndex();
			this.byId("GanttProjectTable").setSelectedIndex(this._sIndex);
			this._sIndex = null;
			this.setBusyOn();

			const oModel = this.getOwnerComponent().getModel("mainModel");
			oModel.callFunction("/autoSchedule", {
				method: "GET",
				urlParameters: {
					noGap: noGap,
					earlyStart: this._uiModel.oData.ganttSettings.earlyStart,
				},
				success: oData => {
					this.getGanttData();
				}
			});
		},

		backEndUpdateTreeDates: function (param) {
			const changes = [];

			changes.push({
				Objnr: param.objnr,
				Plfaz: param.newStart,
				Plsez: param.newFinish
			});
			this.sendChanges(changes, true);
		},

		fnDurationChange: function (oEvent) {
			this.ganttAction("duration_value_change", {
				objnr: this._oModel.oData.elementDetail.Objnr,
				start: null,
				finish: null,
				duration: oEvent.getSource().getValue(),
				autoReschedule: this._uiModel.oData.ganttSettings.autoReschedule,
				noGap: this._uiModel.oData.ganttSettings.resNoGaps
			});
		},

		inputDurationChange: function (c, e, event) {
			const rowValues = event.getSource().getParent().getBindingContext().getObject();
			this.ganttAction("duration_value_change", {
				objnr: rowValues.Objnr,
				start: null,
				finish: null,
				duration: event.getParameter("newValue"),
				autoReschedule: this._uiModel.oData.ganttSettings.autoReschedule,
				noGap: this._uiModel.oData.ganttSettings.resNoGaps
			});

		},

		schedTypeChange: function () {
			this.fnReschedule(this._uiModel.oData.ganttSettings.resNoGaps);
		},

		datePickerIntDialog: function (oEvent) {
			const fieldId = oEvent.getSource().getId();
			const EDITABLE_FIELDS = { idStart: "Plfaz", idFinish: "Plsez" };
			const c = EDITABLE_FIELDS[fieldId];
			if (oEvent.getSource().getAggregation("customData")[0]?.getValue() === "notEditable") {
				this.notUpdateDatePicker(oEvent);
			} else {
				this.datePickerChange(c, null, oEvent);
			}
		},

		notUpdateDatePicker: function (oEvent) {
			const picker = oEvent.getSource();
			const oldDate = oEvent.getSource().getProperty("initialFocusedDateValue");
			picker.setDateValue(oldDate);
		},

		datePickerChange: function (c, e, event) {

			const oField = event.getSource(),
				bValid = this.datePickerValidate(event, true);

			const oBinding = oField.getParent().getBindingContext();
			if (oBinding) {
				const path = oField.getParent().getBindingContext().getPath();
				const index = this.byId("GanttProjectTable").getBinding().getContexts(0).findIndex(x => x.sPath === path);
				this.byId("GanttProjectTable").setSelectedIndex(index);
			}
			const rowData = oBinding ? oBinding.getObject() : this._oModel.getProperty("/elementDetail");
			const setDate = event.getParameter("newValue").length > 0 && bValid ? oField.getDateValue() : null;
			rowData[c] = setDate;

			const start = rowData[c] ? chartUtil.dateToAbap(rowData[c]) : null;
			const finish = rowData[c] ? chartUtil.dateToAbap(rowData[c]) : null;
			const objnr = rowData.Objnr;
			const autoReschedule = this._uiModel.oData.ganttSettings.autoReschedule;
			const noGap = this._uiModel.oData.ganttSettings.resNoGaps;

			this.ganttAction("set" + c, { objnr, start, finish, autoReschedule, noGap });
		},

		fnShapeConnect: function (event) {

			const from = Utility.parseUid(event.getParameter("fromShapeUid")).rowId;
			const to = Utility.parseUid(event.getParameter("toShapeUid")).rowId;
			const type = event.getParameter("type");

			const path = Utility.getShapeDataNameByUid(event.getParameter("fromShapeUid")).replace("/mainBody/0", "");
			const index = this.byId("GanttProjectTable").getBinding().getContexts(0).findIndex(x => x.sPath === path);
			this.byId("GanttProjectTable").setSelectedIndex(index);

			this.sendChangesNew({
				action: "connect",
				fromId: from,
				toId: to,
				type: type
			});

		},

		fnDeletePress: function (event) {

			const dRow = event.getSource().getBindingContext().getObject();
			this._oModel.setProperty("/Relations", this._oModel.getProperty("/Relations").filter(x => x.Source !== dRow.Source || x.Destination !==
				dRow.Destination));

			this._oModel.setProperty("/formRelations", this._oModel.getProperty("/formRelations").filter(x => x.Source !== dRow.Source || x.Destination !==
				dRow.Destination));

			this.sendChangesNew({
				action: "disconnect",
				fromId: dRow.Source,
				toId: dRow.Destination,
				type: dRow.Relation,
			});

		},

		fnShapeContextMenu: function (event) {
			const shape = event.getParameter("shape");
			if (!shape) {
				return;
			}
			const shapeData = shape.getBindingContext().getObject();
			if (shapeData.Type !== "ML") {
				this._oModel.setProperty("/elementDetail", shapeData);
				this.loadFragment("com.noveco.pmwb.view.f.editRelations", function (oPopover) {
					this._oDialog = oPopover;
					this.getView().addDependent(this._oDialog);

					this._oDialog.setModel(this._oModel);
					this._oDialog.setModel(this._uiModel, "header");
					sap.ui.getCore().byId("idPreListRel").getBinding("items").filter([new Filter("Destination", sap.ui.model.FilterOperator.EQ,
						shapeData.Objnr)]);
					sap.ui.getCore().byId("idPostListRel").getBinding("items").filter([new Filter("Source", sap.ui.model.FilterOperator.EQ,
						shapeData.Objnr)]);
					this._oDialog.open();
				}.bind(this));
			}
		},

		fnShapeResize: function (oEvent) {

			const newTime = oEvent.getParameter("newTime");
			const oldTime = oEvent.getParameter("oldTime");

			const sShapeId = oEvent.getParameter("shapeUid");
			const Objnr = Utility.parseUid(sShapeId).rowId;
			const path = Utility.parseUid(sShapeId).shapeDataName.split("/").slice(0, -2).join("/");
			this._sIndex = oEvent.getSource().getTable().getRows().find(x => x.getBindingContext().getPath() === path).getIndex();

			this.ganttAction("duration_shape_resize", {
				objnr: Objnr,
				start: chartUtil.dateToAbap(newTime[0]),
				finish: chartUtil.dateToAbap(newTime[1]),
				startOffset: newTime[0] === oldTime[0],
				autoReschedule: this._uiModel.oData.ganttSettings.autoReschedule,
				noGap: this._uiModel.oData.ganttSettings.resNoGaps
			});

		},

		segmentFormatter: function (bValue) {
			return bValue ? "on" : "off";
		},

		fnShapeDrop: function (oEvent) {

			const Objnr = Utility.parseUid(oEvent.getParameters().lastDraggedShapeUid).rowId;
			const sShapeId = oEvent.getParameter("lastDraggedShapeUid");
			const oDraggedShapeDates = oEvent.getParameter("draggedShapeDates");
			const oldStartDate = oDraggedShapeDates[sShapeId].time;
			const oldFinisDate = oDraggedShapeDates[sShapeId].endTime;
			const newStartDate = oEvent.getParameter("newDateTime");
			const delta = newStartDate.getTime() - oldStartDate.getTime();
			const newFinishDate = new Date(oldFinisDate.getTime() + delta);
			const path = Utility.parseUid(sShapeId).shapeDataName.split("/").slice(0, -2).join("/");
			const row = oEvent.getSource().getTable().getRows().find(x => x.getBindingContext().getPath() === path);

			this._sIndex = row.getIndex();

			this.ganttAction("shiftShape", {
				objnr: Objnr,
				start: chartUtil.dateToAbap(newStartDate),
				finish: chartUtil.dateToAbap(newFinishDate),
				autoReschedule: this._uiModel.oData.ganttSettings.autoReschedule,
				noGap: this._uiModel.oData.ganttSettings.resNoGaps
			});
		},

		appMenuButtons: function (a, eventId, oEvent) {
			switch (eventId) {
				case "PersoRestoreGantt":
					this.onPersoRestore(oEvent);
					break;
				case "PersoGantt":
					this.onPersoButtonPressed(oEvent);
					break;
				case "expendTree":
					if (oEvent.getSource().data().persoId !== "GanttProjectTable") {
						return;
					}
					else if (oEvent.getSource().data().FieldName === "onExpandAll") {
						this.onGanttExpandAll(oEvent);
					}
					else {
						this.onGanttCollapseAll(oEvent);
					}
					break;
			}
		},

		onExportPDF: function () {
			sap.ui.require([
				"sap/gantt/simple/GanttPrinting"
			], function (PrintPdf) {
				const oGanttPrinting = new PrintPdf({
					ganttChart: this.byId("GanttProject")
				});
				return oGanttPrinting.open();
			}.bind(this));
		},

		setBusyOn: function () {
			this.byId("GanttProject").setBusyIndicatorDelay(0);
			this.byId("GanttProject").setBusy(true);
		},

		setBusyOff: function () {
			this.byId("GanttProject").setBusy(false);
		},

		ganttAction: function (action, changes) {

			if (!this._uiModel.getProperty("/ctrl/edit")) {
				const msg = Util.resText("ChangeToEditMode");
				Util.showMsg(msg, "Information");
				return;
			}

			this.byId("GanttProjectTable").setSelectedIndex(this._sIndex);
			this._sIndex = null;
			const oModel = this.getOwnerComponent().getModel("mainModel");
			this.setBusyOn();
			oModel.callFunction("/actionGantt", {
				method: "GET",
				urlParameters: {
					Action: action,
					Parameters: JSON.stringify(changes)
				},
				success: () => {
					Util.setGlobalVar("GCL_SCREEN->LCL_CELEM->DIRTY", "X");
					sap.ui.getCore().getEventBus().publish("ganttTree", "RowSelected", this._showKpi);
					this.getGanttData();
				},
			});

		},

		sendChangesNew: function (changes) {
			if (!this._uiModel.getProperty("/ctrl/edit")) {
				const msg = Util.resText("ChangeToEditMode");
				Util.showMsg(msg, "Information");
				return;
			}
			this.byId("GanttProjectTable").setSelectedIndex(this._sIndex);
			this._sIndex = null;
			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/actionRelations", {
				method: "GET",
				urlParameters: changes,
				success: (oData) => {
					if (oData.Value) {
						const msg = oData.Value;
						Util.showMsg(msg, "Error");
					}

					Util.setGlobalVar("GCL_SCREEN->LCL_CELEM->DIRTY", "X");

					if (changes.action === "connect") {
						if (this._uiModel.oData.ganttSettings.autoReschedule) {
							this.fnReschedule(this._uiModel.oData.ganttSettings.resNoGaps);
						}
						else {
							this.getGanttData();
						}
					}
					else {
						this.getGanttData();
					}

				},
				error: function (oError) { }
			});
		},

		highlight: function (sObjnr, oList) {
			if (sObjnr && oList) {
				if (oList.find(x => x === sObjnr)) {
					return "Information";
				}
				else {
					return null;
				}
			}
			return null;
		},

		// fnPickerDateEditableStart: function (isEdit, dataRow) {
		// 	return this.fnPickerDateEditable(isEdit, dataRow, "Plfaz");
		// },
		// fnPickerDateEditableFinish: function (isEdit, dataRow) {
		// 	return this.fnPickerDateEditable(isEdit, dataRow, "Plsez");
		// },

		fnPickerDateEditable: function (isEdit, dataRow, fieldName = null) {
			return chartUtil.fnCheckDateEditable(isEdit, dataRow, fieldName);
		},

		fnDurationEditable: function (isEdit, row) {
			if (row?.noSchedule || !isEdit) { return false; }
			const constraints = row.Einsa !== "1" || row.Einse !== "1";
			return row.sType !== "NP" && row.sType !== "OR" && row.sType !== "NE" && constraints;
		},

		milColumnFactory: function (sId, oContext) {

			const description = oContext.getObject().description;
			const value = oContext.getObject().value;
			const valueOutput = function () {

				if (description === "Completed" || description === "On Time?") {
					return new sap.ui.core.Icon({
						src: constParam.statIcon(value).icon,
						color: constParam.statIcon(value).color
					});
				}
				else if (description === "Prog. analysis" || description === "Offset to fin.") {
					return new sap.m.CheckBox({
						selected: {
							path: "{value}"
						},
						editable: false
					});
				}
				else {
					return new sap.m.Text({
						text: "{value}"
					});
				}
			};

			return new sap.m.ColumnListItem({
				cells: [new sap.m.ObjectIdentifier({
					title: "{description}"
				}), valueOutput()]
			});
		}

	});
});