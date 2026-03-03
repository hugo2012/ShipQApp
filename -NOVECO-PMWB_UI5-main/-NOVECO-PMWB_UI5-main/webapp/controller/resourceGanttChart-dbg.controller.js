sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/utils/serverMessages",
	"com/noveco/pmwb/utils/ganttChartUtils",
	"sap/ui/model/Filter",
	"sap/ui/core/Fragment",
	"com/noveco/pmwb/utils/jsonDynTable",
	"com/noveco/pmwb/utils/constParam",
	"sap/m/MessageBox",
	"sap/m/Dialog",
	"sap/m/DialogType",
	"sap/m/Button",
	"sap/m/ButtonType",
	"sap/m/Text",
	"com/noveco/pmwb/custom/Text"

], function (Controller, Util, srvMessages, chartUtil, Filter, Fragment, dynTable, constParam, MessageBox, Dialog,
	DialogType, Button, ButtonType, Text, customText) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.resourceGanttChart", {

		chartUtil: chartUtil,

		onInit: function () {

			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onCancelGantt, this);
			sap.ui.getCore().getEventBus().subscribe("gantt", "Init", this.initGantt, this);
			sap.ui.getCore().getEventBus().subscribe("gantt", "filter", this.filterCall, this);
			sap.ui.getCore().getEventBus().subscribe("menu", "expendTree", this.appMenuButtons, this);
			sap.ui.getCore().getEventBus().subscribe("gantt", "selectRow", this.allocRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("menu", "ReloadSim", this.onReloadSimulation, this);

			this._oModel = new sap.ui.model.json.JSONModel();
			this._uiModel = this.uiModel();
			this._treeModel = this.treeModel();
			this._mainModel = this.getOwnerComponent().getModel("mainModel");

			this._oModel.setData({
				edit: false
			});

			const oView = this.getView();

			oView.setModel(this._oModel);
			oView.setModel(this._uiModel, "header");

			this._resLoaded(true);

			this._uiModel.oData.resGantt = {
				treeView: false,
				allocDisable: true,
				filterBtnVisible: true
			};

			this._init = true;

			chartUtil.setTableBinding("/gantt_rows", this.byId("GanttProjectSimTable"));
			chartUtil.setTableBinding("/res_rows", this.byId("GanttResourcesTable"));

			this.attachEvents();

		},

		onExit: function () {
			sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onCancelGantt, this);
			sap.ui.getCore().getEventBus().unsubscribe("gantt", "Init", this.initGantt, this);
			sap.ui.getCore().getEventBus().unsubscribe("gantt", "filter", this.filterCall, this);
			sap.ui.getCore().getEventBus().unsubscribe("menu", "expendTree", this.appMenuButtons, this);
			sap.ui.getCore().getEventBus().unsubscribe("gantt", "selectRow", this.allocRowSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("menu", "ReloadSim", this.onReloadSimulation, this);
		},

		appMenuButtons: function (a, eventId, oEvent) {

			if (this.oRouter().getHashChanger().getHash() !== "resource") { return; }

			switch (eventId) {
				case "PersoRestoreGantt":
					break;
				case "PersoGantt":
					break;
				case "selProfile":
					break;
				case "expendTree":
					if (oEvent.getSource().data().persoId !== "GanttProjectSimTable") { return; }
					else if (oEvent.getSource().data().FieldName === "onExpandAll") { this.onGanttExpandAll(oEvent); }
					else { this.onGanttCollapseAll(oEvent); }
					break;
			}
		},

		onGanttExpandAll: function (oEvent) {
			const oTable = this.byId(oEvent.getSource().data("persoId"));
			const selIndex = oTable.getSelectedIndex();
			if (selIndex !== -1) { Util.expandFromNode(oTable.getSelectedIndex(), oTable); }
		},

		onGanttCollapseAll: function (oEvent) {
			const oTable = this.byId(oEvent.getSource().data("persoId"));
			const selIndex = oTable.getSelectedIndex();
			if (selIndex !== -1) { oTable.collapse(selIndex); }
		},

		_onRouteMatched: function (oEvent) {

			console.log("resourse");
			this._uiModel.setProperty("/ui/sideCurrent", "res_gantt");

			this.onPageNavigation();

			this._uiModel.setProperty("/ui/btnRecalcVisible", false);
			this._uiModel.setProperty("/resGantt/treeView", false);
			this._uiModel.setProperty("/resGantt/allocIcon", "sap-icon://family-care");
			this._uiModel.setProperty("/resGantt/filterBtnVisible", true);

			const oTableGanttProj = this.byId("GanttProjectSim");
			oTableGanttProj.redraw();
			oTableGanttProj.setSelectionPanelSize("30%");
			const oTableGantt = this.byId("GanttResources");
			oTableGantt.redraw();
			oTableGantt.setSelectionPanelSize("30%");

			Util.backEndFunction({
				action: "ROUTING_TARGET",
				name: "",
				value: "RES_GANTT"
			});
			this.onGanttOpen(this._treeModel);

		},

		attachEvents: function () {

			const oProjectGanttChart = this.byId("GanttProjectSim");
			const oProjectGanttTable = oProjectGanttChart.getTable();

			const oRouter = sap.ui.core.UIComponent.getRouterFor(this);
			oRouter.getRoute("resourceGantt").attachPatternMatched(this._onRouteMatched, this);

			// Disable auto scroll on Project Table ( experimental )
			oProjectGanttTable._getDragAndDropExtension()._oDelegate.ondragover = function (oEvent) {
				return;
			};

			oProjectGanttChart.attachShapeMouseEnter((event) => {

				const shape = event.getParameter("shape");
				event.getSource()._getDragDropExtension().getNumberOfDragObject = function () {
					return "";
				};
				if (!this._isDrag &&
					!shape.getSelected() &&
					shape.getSelectable()) {
					shape.setSelected(true, true);
				}

			});

			oProjectGanttChart.attachDragStart(function (event) {
				this._isDrag = true;
				this.addStyleClass("hideSelect");
			});

			oProjectGanttChart.attachShapePress((event) => {
				const shape = event.getParameter("shape");
				const context = shape.getBindingContext().getObject();

				if (shape) {
					const isAllocIcon = shape.getShapeId().includes("allocIcon");
					event.preventDefault();
					this._oModel.setProperty("/elementDetail", context);
					if (isAllocIcon) { this.allocationReport(context); }
					else {
						const index = shape.getParent().getParent().getIndex();
						this.byId("GanttProjectSimTable").setSelectedIndex(index);
					}
				}
			});

			oProjectGanttChart.attachShapeDoubleClick((event) => {
				const shapeData = event.getParameter("shape").getBindingContext().getObject();
				this._oModel.setProperty("/elementDetail", shapeData);
				this.allocationReport(shapeData);
			});

			// zoom changed
			const ganttToolBar = this.byId("resGanttToolbar");

			ganttToolBar.attachZoomStopChange((oEvent) => {

				chartUtil.syncHorizon(this.byId("GanttResources"));
				let index = oProjectGanttTable.getSelectedIndex();
				index = index !== -1 ? index : 0;
				const selData = oProjectGanttTable.getContextByIndex(index).getObject();

				let shapeData;
				if (selData.projBody) {
					shapeData = selData.projBody[0];
				}
				else if (selData.allocationShape) {
					shapeData = selData.allocationShape[0];
				}
				else {
					shapeData = null;
				}

				const start = shapeData.StartDate;
				const finish = shapeData.FinishDate;
				chartUtil.setVisibleHorison(oProjectGanttChart, start, finish);

			});

		},

		onProjAllocatedRes: function () {

			const oTableResGantt = this.byId("GanttResourcesTable");
			const index = oTableResGantt.getSelectedIndex();
			if (index === -1) {
				Util.showMsg(Util.i18nText("screen-SelectResource"));
				return;
			}
			const data = oTableResGantt.getContextByIndex(index).getObject();
			const shapeData = {
				name: data.Name
			};

			const oProjTable = this.byId("GanttProjectSimTable");
			const projIndex = oProjTable.getSelectedIndex();

			this._oModel.setProperty("/elementDetail", {
				elTitle: [data.POST1, " (", data.RES_NAME, ")"].join(" ")
			});

			if (!this._oAllocDialog) {
				Fragment.load({
					name: "com.noveco.pmwb.view.f.ganttAllocationDetails",
					controller: this
				}).then((oDialog) => {

					this._oAllocDialog = oDialog;
					this._oAllocDialog.setModel(this._oModel);
					this._oAllocDialog.setModel(this._uiModel, "header");

					sap.ui.getCore().byId("idAllocationTable").setFixedColumnCount(6);

					function userCode(dynData) {
						const objnr = projIndex !== -1 ? oProjTable.getContextByIndex(projIndex).getObject().Objnr : undefined;
						//  Highligh current project
						if (objnr) {
							const selRow = dynData.find(x => x.OBJNR === objnr);
							if (selRow) {
								selRow.highColor = "Information";
							}
							// Mark Overallocated
							dynData.forEach(function (row) {
								row.bkgColor = row.EXCEPTION.length === 0 ? undefined : constParam.colorModel().ganttOverAllocated;
							});
						}

						// remove 0 values
						return dynData.reduce(function (acc, row) {
							return [...acc, Object.entries(row).reduce(function (a, r) {
								if (r[1] === 0) { r[1] = null; }
								a[r[0]] = r[1];
								return a;
							}, {})];
						}, []);

					}

					dynTable.loadTable({
						type: "RES_ALLOC_REPORT",
						parameter: shapeData.name,
						skipColumns: ["ARBPL", "ARBPL_NAME", "PLANS_NAME", "WERKS"],
						columnOrder: ["ICON", "PSPID", "IDENTIFICATION", "PERSON_NAME", "RES_NAME", "TOTAL"],
						hideEmptyFields: true,
						no_chart: true,
						userTemplate: (sName, fType) => {
							return this.resAllocUserTemplate(sName, fType);
						},
						userCode: userCode
					}, sap.ui.getCore().byId("idAllocationTable"), this)
						.then((dynData) => {
							this._oModel.setProperty("/dynData", dynData);
						});
					this._oAllocDialog.open();
				});
			}
		},

		allocationReport: function (shapeData) {
			this._oModel.setProperty("/elementDetail", shapeData);
			if (!this._oAllocDialog) {
				Fragment.load({
					name: "com.noveco.pmwb.view.f.ganttAllocationDetails",
					controller: this
				}).then((oDialog) => {

					this._oAllocDialog = oDialog;
					this._oAllocDialog.setModel(this._oModel);
					this._oAllocDialog.setModel(this._uiModel, "header");

					dynTable.loadTable({
						type: "REPORT_RES_USED",
						parameter: (typeof shapeData.Type === "undefined") ? shapeData.objnr + "," + shapeData.resName + ",NA" : shapeData.objnr +
							",NA," + shapeData.Type,
						hideEmptyFields: true,
						userTemplate: (sName, fType) => {
							return this.allocUserTemplate(sName, fType);
						}
					}, sap.ui.getCore().byId("idAllocationTable"), this)
						.then((dynData) => {
							this._oModel.setProperty("/dynData", dynData);
						});
					this._oAllocDialog.open();
				});
			}
		},

		onReport: function (oEvent) {

			const btnAction = oEvent.getSource().data("key");
			const selectedIndex = this.byId("GanttProjectSimTable").getSelectedIndex() >= 0 ? this.byId("GanttProjectSimTable").getSelectedIndex() : 0;

			this._oModel.setProperty("/elementDetail", {
				elTitle: "",
				index: selectedIndex,
				action: btnAction,
				nodeKey: this.byId("GanttProjectSimTable").getContextByIndex(selectedIndex).getObject().NodeKey
			});

			if (!this._oAllocDialog) {
				Fragment.load({
					name: btnAction === "REPORT" ? "com.noveco.pmwb.view.f.ganttReportAllocation" : "com.noveco.pmwb.view.f.ganttAllocationDetails",
					controller: this
				}).then((oDialog) => {

					this._oAllocDialog = oDialog;
					this._oAllocDialog.setModel(this._oModel);
					this._oAllocDialog.setModel(this._uiModel, "header");
					this._oAllocDialog.setModel(this.getOwnerComponent().getModel("i18n"), "i18n");

					sap.ui.getCore().byId("idAllocationTable").setFixedColumnCount(btnAction === "REPORT" ? 8 : 4);
					if (btnAction === "REPORT") { sap.ui.getCore().byId("idAllocationTable").setFixedBottomRowCount(1); }
					else { sap.ui.getCore().byId("idAllocationTable").setFixedBottomRowCount(0); }
					this.reportData("IDENTIFICATION");
					this._oAllocDialog.open();
				});
			}
		},

		onProjAllocated: function () {
			const oTableGantt = this.byId("GanttProjectSim");
			const index = oTableGantt.getTable().getSelectedIndices();
			if (index.length !== 0) {
				this.allocationReport(oTableGantt.getTable().getContextByIndex(index[0]).getObject().shape4[0]);
			}
		},

		reportData: function (groupBy) {
			const param = this._oModel.getProperty("/elementDetail");

			dynTable.loadTable({
				type: param.action === "REPORT" ? "proj_report" : "proj_report2",
				parameter: param.nodeKey,
				columnOrder: [groupBy],
				hideEmptyFields: true,
				userTemplate: (sName, fType) => {
					return this.summaryReportTemplate(sName, fType, param.action === "REPORT2");
				}
			}, sap.ui.getCore().byId("idAllocationTable"), this)
				.then((dynData) => {
					if (param.action === "REPORT") {
						const columns = dynData.tableCols.map(x => ({
							ColumnName: x.field,
							DoSum: x.fieldType === "I" && !["RATE", "RES_RATE"].includes(x.field) ? "X" : " "
						}));
						this._oModel.setProperty("/rows", {
							nodes: Util.doGroup1(groupBy, dynData.tableRows, columns)
						});
					}
					this._oModel.setProperty("/dynData", dynData);
				});
		},

		onGroup: function (oEvent) {
			this.reportData(oEvent.getSource().getSelectedKey());
		},

		allocRowSelected: function (a, b, oEvent) {

			if (this.oRouter().getHashChanger().getHash() !== "resource") { return; }

			const resRow = oEvent.getSource().getBindingContext().getObject();

			const prjTable = this.byId("GanttProjectSimTable");
			const prjIndex = prjTable.getSelectedIndex();
			if (prjIndex === -1) {
				Util.showMsg("Project Element Not Selected", "Information");
				return;
			}
			const prjRow = prjTable.getContextByIndex(prjIndex).getObject();

			const nodeKeys = [resRow.NodeKey];
			const objnr = prjRow.Objnr;
			const resName = prjRow.ResName;

			if (oEvent.getParameter("selected")) {

				this.allocateResources(resRow, prjRow);

			} else {

				const deallocateArray = [];
				deallocateArray.push({
					proj_node: this._oModel.oData.gantt_rows_data.find(x => x.Objnr === objnr && x.Name === resRow.Name).NodeKey,
					res_node: nodeKeys,
					res_name: resName
				});
				this.deallocateResources(deallocateArray);
			}

		},

		onGanttRowSelectionChange: function (oEvent) {

			// this.applyResFilter();

			const userInteration = oEvent.getParameter("userInteraction");
			const oTableGantt = this.byId("GanttProjectSim");
			const oTable = oTableGantt.getTable();
			let index = oTable.getSelectedIndex();
			index = index < 0 ? 0 : index;
			const context = oTable.getContextByIndex(index).getObject();

			if (oEvent) {
				this._oFilter.filter = (context && context.toolTip) || [];
				this._oFilter.proj_filter = this._oFilter.proj_filter || [];
			}

			this.byId("idResourceFilter").setPressed(this._oFilter.filter.length > 0 || this._oFilter.proj_filter.length > 0);
			this.byId("idResourceFilter").setEnabled(this._oFilter.filter.length > 0 || this._oFilter.proj_filter.length > 0);

			if (oEvent.getParameters().rowContext) {
				const row = oEvent.getParameters().rowContext.getObject();
				let rowData;
				if (row.projBody) {
					rowData = row.projBody[0];
				} else if (row.allocationShape) {
					rowData = row.allocationShape[0];
				} else {
					rowData = null;
				}
				if (rowData && userInteration) {
					chartUtil.setVisibleHorison(this.byId("GanttProjectSim"), rowData.StartDate, rowData.FinishDate);
				}
				this.applyResFilter();
				this.filterButtons(true);
				this._uiModel.setProperty("/resGantt/allowDeallocate", !!+row.ALLOCATED_HRS);
			} else {
				this._uiModel.setProperty("/resGantt/allowDeallocate", false);
			}

		},

		onDealocateRes: function () {
			return;
		},

		resAllocUserTemplate: function (sName, fType) {
			switch (sName) {
				case "PSPID":
					return new sap.m.ObjectIdentifier({
						title: {
							path: sName
						},
						text: {
							path: "POST1"
						},
					}).addStyleClass("noWrap");
				case "IDENTIFICATION":
					return new sap.m.ObjectIdentifier({
						title: {
							path: sName
						},
						text: {
							path: "DESCRIPTION"
						},
					}).addStyleClass("noWrap");
				case "ICON":
					return new sap.ui.core.Icon({
						src: {
							path: sName,
							formatter: function (v) {
								return constParam.treeIcon(v);
							}
						},
						color: {
							path: "Type",
							formatter: function (v) {
								return constParam.treeIconColor(v);
							}
						},
						width: "30px",
						visible: true
					});
				case "RES_RATE":
				case "RATE":
					return new Text({
						text: {
							path: sName,
							type: new sap.ui.model.type.String(),
							formatter: function (value) {
								return parseFloat(value).toFixed(1);
							},
						},
					});

				default:
					return fType === "I" ? new customText({
						text: {
							path: sName,
							formatter: function (value) {
								if (value) {
									const oFormat = sap.ui.core.format.NumberFormat.getFloatInstance({
										groupingEnabled: true,
										groupingSeparator: ",",
										minFractionDigits: 0,
										maxFractionDigits: 0,
										preserveDecimals: false
									});
									return oFormat.format(+value);
								} else { return null; }
							}
						},
						rowHeight: "51px",
						backgroundColor: {
							parts: [{
								path: sName
							}, {
								path: "bkgColor"
							}],
							formatter: function (sValue, bkgColor) {
								if (sName === "TOTAL") { return ""; }
								if (sValue && sValue !== 0 && bkgColor) { return bkgColor; }
								return "";
							}
						},
						textAlign: "End"
					}) :
						new sap.m.Label({
							text: {
								path: sName,
								type: fType === "I" ? Util.floatType(0) : new sap.ui.model.type.String(),
								formatter: function (value) {
									return value;
								}
							}
						});
			}
		},

		summaryReportTemplate: function (sName, fType, highligh) {

			switch (sName) {
				case "ICON":
				case "EXCEPTION":
					return new sap.ui.core.Icon({
						src: {
							path: sName,
							formatter: function (code) {
								return constParam.statIcon(code).icon;
							}
						},
						color: {
							path: sName,
							formatter: function (code) {
								return constParam.statIcon(code).color;
							}
						},
						width: "15px",
						visible: true
					});
				default:
					return new customText({
						text: {
							parts: [{
								path: sName
							},
								fType,
							],
							formatter: function (value, valueType) {
								if (valueType === "I" || typeof value === "number") {
									if (value === 0) { return null; }
									const oFormat = sap.ui.core.format.NumberFormat.getFloatInstance({
										groupingEnabled: true,
										groupingSeparator: ",",
										minFractionDigits: 0,
										maxFractionDigits: 0,
										preserveDecimals: false
									});
									return oFormat.format(parseFloat(value));
								} else { return value; }
							}
						},
						textAlign: fType === "I" ? "End" : "Begin",
						rowHeight: "29px",
						backgroundColor: highligh ? {
							path: "PSPID",
							formatter: function (header) {
								if (header && header.length > 0) { return "#c4dde7"; }
								return "";
							}
						} : "",
					});
			}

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
						new Text({
							text: {
								path: "RES_NAME",
								type: new sap.ui.model.type.String()
							},
							wrapping: false,
						}).addStyleClass("subText"), "vBoxPerson"
					);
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
						new Text({
							text: {
								path: "DESCRIPTION",
								type: new sap.ui.model.type.String(),
							},
							wrapping: false,
						}).addStyleClass("subText"), "vBoxProject"
					);
				case "RES_RATE":
				case "RATE":
					return new Text({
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
								} else {
									return value;
								}
							},
							customData: new sap.ui.core.CustomData({
								key: "text-color",
								writeToDom: true,
								value: "TEST_TEST"
							})
						},
					}).addStyleClass(cellClass(sName));
			}

		},

		onCancelGantt: function () {
			const skipList = ["resourceColumns", "resourceColumns", "resnames"];
			Util.resetModel(this._oModel, skipList);
			this._resLoaded(false);
		},

		closeElementDialog: function () {
			this._oAllocDialog.close();
			this._oAllocDialog.destroy();
			this._oAllocDialog = null;
		},

		onAfterRendering: function () { },

		monthDays: function (buper) {
			const year = buper.slice(0, 4);
			const month = buper.slice(4);
			return new Date(year, month, 0).getDate();
		},

		getResourceAllocation: function () {
			this._visibleRow = this.byId("GanttProjectSimTable").getFirstVisibleRow();
			const fetchData = (sEntitySet, sDataTable, callFunc) => {
				return new Promise((resolve, reject) => {
					this._mainModel.read(sEntitySet, {
						success: ({ results }) => {
							this._oModel.setProperty("/" + sDataTable, results);
							resolve(callFunc);
						}
					});
				});
			};

			const fnCall = (fnName, sDataTable) => {
				return new Promise((resolve, reject) => {
					this._mainModel.callFunction(fnName, {
						method: "GET",
						urlParameters: {
							Objnr: "-",
							Type: "R"
						},
						success: ({ results }) => {
							this._oModel.setProperty("/" + sDataTable, results);
							resolve();
						}
					});
				});
			};

			Promise.all([
				fnCall("/getWbResAllocations", "allocations"),
				fetchData("/ResourceNodeSet", "res_rows_data"),
				fetchData("/ResourceAllocationSet", "res_alloc"),
				fetchData("/ProjectGanttNodeSet", "gantt_rows_data"),
				fetchData("/ProjectGanttAllocationsSet", "gantt_alloc", () => {

					srvMessages.hide();
					if (this._oModel.getProperty("/res_rows_data").length === 1) { return; } // no resouce data found

					const buildGantt = (sType, oStartEnd = null) => {

						const oDataTree = this._oModel.oData[sType + "_rows_data"];
						const oDataAllocations = this._oModel.oData[sType + "_alloc"];
						let oTree;

						if (sType === "res") {
							// Fill resource gantt data
							oTree = oDataTree.reduce((acc, row) => {
								row.mainBody = [];
								oDataAllocations.filter(r => row.Name === r.Werks + r.Objid + r.Plans + r.Pernr)
									.forEach((alloc_row) => {

										alloc_row.StartDate = sap.gantt.misc.Format.abapTimestampToDate(alloc_row.Buper + "0103");
										alloc_row.FinishDate = sap.gantt.misc.Format.abapTimestampToDate(alloc_row.Buper + this.monthDays(alloc_row.Buper) +
											"21");
										alloc_row.AvailableHrs = parseFloat(alloc_row.AvailableHrs).toFixed(0);
										alloc_row.AllocatedHrs = parseFloat(alloc_row.AllocatedHrs).toFixed(0);
										alloc_row.NonAllocatedHrs = parseFloat(alloc_row.NonAllocatedHrs).toFixed(0);

										alloc_row.Value = alloc_row.AllocatedHrs / alloc_row.AvailableHrs * 100; //100 - (alloc_row.NonAllocatedHrs / alloc_row.AvailableHrs * 100); 
										alloc_row.LABEL = parseInt(alloc_row.AvailableHrs - alloc_row.AllocatedHrs, 10);

										if (alloc_row.Value > 100) {
											alloc_row.statusColor = constParam.colorModel().ganttResRed;
										}
										else if (+alloc_row.AllocatedHrs !== 0) {
											alloc_row.statusColor = constParam.colorModel().ganttResBlue;
										}
										else {
											alloc_row.statusColor = constParam.colorModel().ganttResGreen;
										}

										const newProgressFinish = new Date((alloc_row.FinishDate.getTime() - alloc_row.StartDate.getTime()) * alloc_row.Value /
											100 + alloc_row.StartDate
												.getTime());

										alloc_row.Middle = new Date(alloc_row.StartDate.getTime() + (alloc_row.FinishDate.getTime() - alloc_row.StartDate.getTime()) /
											2);
										alloc_row.AllocationFinish = newProgressFinish;
										row.mainBody.push(alloc_row);
										// row.periods.push(alloc_row);
										row.PlanAllowed = true;

									});

								row.requirements = true;
								row.NOT_ALLOCATED_HRS = parseFloat(row.NOT_ALLOCATED_HRS).toFixed(0);
								row.ALLOCATED_HRS = parseFloat(row.ALLOCATED_HRS).toFixed(0);
								row.AVAILABLE_HRS = parseFloat(row.AVAILABLE_HRS).toFixed(0);

								if (row.Type !== "PER" && row.RES_NAME === "") {
									delete row.RES_NAME;
									row.hideSelect = true;
								}
								acc.push(row);
								return acc;
							}, []);

						}
						if (sType === "gantt") {
							oTree = oDataTree.reduce((acc, row) => {

								const oResName = {};

								if (+row.REQUIRED_HRS === 0) //remove non planing elements
								{ return acc; }

								const allocByObjnr = oDataAllocations.filter(r => row.Objnr === r.Objnr);
								allocByObjnr.forEach(alloc_row => {
									// create resource names with allocations

									alloc_row.StartDate = sap.gantt.misc.Format.abapTimestampToDate(alloc_row.Buper + "0103");
									alloc_row.FinishDate = sap.gantt.misc.Format.abapTimestampToDate(alloc_row.Buper + this.monthDays(alloc_row.Buper) +
										"21");

									if (!row.Plfaz) { row.Plfaz = alloc_row.StartDate; }
									if (!row.Plsez) { row.Plsez = alloc_row.FinishDate; }

									if (row.Plfaz > alloc_row.StartDate && row.Plfaz < alloc_row.FinishDate) {
										alloc_row.StartDate =
											new Date(row.Plfaz.setHours(0, 0, 0));
									}
									else if (chartUtil.dateToAbap(row.Plfaz) === chartUtil.dateToAbap(alloc_row.StartDate) ||
										chartUtil.dateToAbap(row.Plfaz) === chartUtil.dateToAbap(alloc_row.FinishDate)) {
										alloc_row.StartDate =
											new Date(row.Plfaz.setHours(0, 0, 0));
									}

									if (row.Plsez > alloc_row.StartDate && row.Plsez < alloc_row.FinishDate) {
										alloc_row.FinishDate =
											new Date(row.Plsez.setHours(23, 59, 59));
									}
									else if (chartUtil.dateToAbap(row.Plsez) === chartUtil.dateToAbap(alloc_row.StartDate) ||
										chartUtil.dateToAbap(row.Plsez) === chartUtil.dateToAbap(alloc_row.FinishDate)) {
										alloc_row.FinishDate =
											new Date(row.Plsez.setHours(23, 59, 59));
									}

									oResName[alloc_row.ResName] = oResName[alloc_row.ResName] ? oResName[alloc_row.ResName] : [];
									oResName[alloc_row.ResName].push(alloc_row);
								});

								// var frow = oStartEnd.find(r => r.Objnr === row.Objnr);
								row.projBody = [];
								row.shape4 = [];
								const pBody = {}; // Object.assign({}, frow.mainBody[0]);
								const shape4 = {};

								pBody.Objnr = row.Objnr;
								pBody.ProjId = row.PROJ_ID;
								pBody.label = row.POST1;
								pBody.Type = row.Type;
								pBody.StartDate = row.Plfaz;
								pBody.FinishDate = row.Plsez;
								pBody.DurationScheduled = row.DurationScheduled;
								// row.DurationScheduled = row.DurationScheduled;

								shape4.StartDate = row.Plfaz;
								shape4.FinishDate = row.Plsez;
								shape4.name = row.POST1;
								shape4.Type = row.Type;
								shape4.objnr = row.Objnr;
								shape4.draggable = true;
								shape4.selectable = true;
								shape4.elTitle = row.IDENTIFICATION + " " + row.POST1;

								const getUtilColor = function (value) {
									switch (true) {
										case (+value === 0):
											return "sapUiChartPaletteSemanticBadLight3";
										case (+value === 100):
											return "sapUiChartPaletteSemanticGoodLight3";
										default:
											return "sapUiChartPaletteSemanticCriticalLight3";
									}
								};

								if (allocByObjnr.length > 0) {
									pBody.Utilization = parseFloat(+row.ALLOCATED_HRS / +row.REQUIRED_HRS * 100).toFixed(0);
									pBody.utilizationColor = getUtilColor(pBody.Utilization);
									pBody.requirements = 1;
									row.requirements = true;
								} else {
									pBody.requirements = 0;
									row.requirements = false;
								}

								row.REQUIRED_HRS = parseFloat(row.REQUIRED_HRS).toFixed(0);
								row.ALLOCATED_HRS = parseFloat(row.ALLOCATED_HRS).toFixed(0);
								row.NOT_ALLOCATED_HRS = parseFloat(row.NOT_ALLOCATED_HRS).toFixed(0);

								row.projBody.push(pBody); // write node total allocations
								row.shape4.push(shape4);

								acc.push(row);

								// add resource name allocation to tree.
								Object.keys(oResName).sort().forEach((res_rows) => {

									const nodeRequired = {};
									const allocSS = oResName[res_rows].reduce(function (a, period) {
										if (!a.StartDate || a.StartDate > period.StartDate) { a.StartDate = period.StartDate; } //wb_data.StartDate;
										if (!a.FinishDate || a.FinishDate < period.FinishDate) { a.FinishDate = period.FinishDate; } //wb_data.FinishDate;
										a.Objnr = period.Objnr;
										a.Id = row.Id;
										a.Parent = row.Parent;
										return a;
									}, {});

									allocSS.draggable = false;
									allocSS.selectable = true;
									allocSS.name = res_rows;
									allocSS.objnr = row.Objnr;
									allocSS.resName = res_rows;
									allocSS.AllocOAWarning = this._oModel.getProperty("/allocations").find(x => x.Objnr === row.Objnr && x.Identifier ===
										res_rows && x.OverAllocated) ? "#ff0011" : "#008cff";
									// allocations.push(allocSS);

									oResName[res_rows].forEach(function (period) {
										if (allocSS.StartDate >= period.StartDate && allocSS.StartDate <= period.FinishDate) {
											period.labelDate = pBody.FinishDate;
											period.label = res_rows;
										}
										period.requirements = 1; // don;t show node allocation fill (large)
										period.Utilization1 = parseFloat(+period.AllocatedHrs / +period.RequiredHrs * 100).toFixed(0);
										period.utilizationColor = getUtilColor(period.Utilization1);

										nodeRequired.REQUIRED_HRS = nodeRequired.REQUIRED_HRS ? +nodeRequired.REQUIRED_HRS + +period.RequiredHrs :
											+period.RequiredHrs;
										nodeRequired.ALLOCATED_HRS = nodeRequired.ALLOCATED_HRS ? +nodeRequired.ALLOCATED_HRS + +period.AllocatedHrs :
											+period.AllocatedHrs;
										nodeRequired.NOT_ALLOCATED_HRS = nodeRequired.NOT_ALLOCATED_HRS ? +nodeRequired.NOT_ALLOCATED_HRS + +
											period.NonAllocatedHrs : +period.NonAllocatedHrs;

									});

									allocSS.AllocExist = nodeRequired.ALLOCATED_HRS !== 0;
									allocSS.elTitle = row.IDENTIFICATION + " " + row.POST1;

									const oNode = {
										Id: `${row.Objnr}${res_rows}`, // lastNode.toString().padStart(6, "0"),
										Tlevel: (+row.Tlevel + 1).toString().padStart(2, "0"),
										POST1: res_rows,
										Objnr: row.Objnr,
										ResName: res_rows,
										RES_NAME: res_rows,
										elTitle: row.IDENTIFICATION + " " + row.POST1,
										allocatedPos: row.allocatedPos,
										shape4: [allocSS],
										allocationShape: oResName[res_rows],
										Parent: row.Id,
										Type: "ACT",
										requirements: true,
										NodeKey: row.NodeKey,
										REQUIRED_HRS: parseFloat(nodeRequired.REQUIRED_HRS).toFixed(0),
										ALLOCATED_HRS: parseFloat(nodeRequired.ALLOCATED_HRS).toFixed(0),
										NOT_ALLOCATED_HRS: parseFloat(nodeRequired.NOT_ALLOCATED_HRS).toFixed(0),
										PlanAllowed: true
									};
									acc.push(oNode);
								});
								return acc;
							}, []);
						}
						return oTree;
					};

					const fillTooltip = function (flatData) {
						const res_list = [];
						flatData.forEach((dataRow, index, oData) => {
							if (dataRow.RES_NAME || typeof dataRow.RES_NAME === "string") {
								res_list.push(dataRow.RES_NAME);
								const get_parent = (row, res_name, parentForChildren) => {
									if (Array.isArray(row.toolTip)) { row.toolTip.push(res_name); }
									else { row.toolTip = [res_name]; }

									row.toolTip = [...new Set(row.toolTip)];
									const parentNode = oData.find(x => x.Id === row.Parent);
									if (!parentNode || parentNode.Id === row.Id || parentForChildren) { return; }

									get_parent(parentNode, res_name, true);
								};
								get_parent(dataRow, dataRow.RES_NAME.length !== 0 ? dataRow.RES_NAME : "");
							}
						});
						return [...new Set(res_list)].reduce((a, x) => [...a, {
							Name: x
						}], []);
					};

					const res_rows = buildGantt("res");
					fillTooltip(res_rows);

					const gantt_rows = buildGantt("gantt"); //, oStartFinish);

					this._oModel.setProperty("/resnames", fillTooltip(gantt_rows));

					if (this._oModel.getProperty("/gantt_rows")) {
						const filters = Util.getChildren(this._oModel.getProperty("/gantt_rows"), "/gantt_rows/nodes").filter(x => x.FILTER);
						gantt_rows.forEach((row) => {
							if (row.Id && filters.find(x => x.Id === row.Id) && row.ResName && filters.find(x => x.ResName === row.ResName)) {
								row.FILTER =
									true;
							}
						});
					}

					this._oModel.setProperty("/proj_flat", gantt_rows);
					this._oModel.setProperty("/gantt_rows", Util.buildTree(gantt_rows, "Id", "Parent", "000000"), false);

					this._oModel.setProperty("/res_data", res_rows);
					// 
					this.applyResFilter();
					if (this._visibleRow) {
						this.byId("GanttProjectSimTable").setFirstVisibleRow(this._visibleRow);
						this._visibleRow = null;
					}
					Util.getProjHdr(this.getOwnerComponent().getModel("mainModel"), this._uiModel);
					this._checkTotalHorizonScope();

					if (this.byId("GanttProjectSimTable").getSelectedIndex() === -1) { this.byId("GanttProjectSimTable").setSelectedIndex(0); }

				})
			])
				.then((actionList) => {
					actionList.forEach((action) => {
						if (action) { action(); }
					});
				});
		},

		_checkTotalHorizonScope: function () {
			const oGanttContainer = this.byId("resGanttContainer");

			if (this._init) { oGanttContainer.getGanttCharts().forEach(x => chartUtil.totalHorizonUpdate(x, this._oModel.getProperty("/proj_flat"), this._init)); }
			else { chartUtil.totalHorizonUpdate(oGanttContainer.getGanttCharts()[0], this._oModel.getProperty("/proj_flat"), this._init); }

			this._init = false;
		},

		selectBoxUpdate: function (inputData) {

			const data = inputData || this._oModel.getProperty("/view_flat");

			const oTableGantt = this.byId("GanttProjectSim");
			const oTable = oTableGantt.getTable();
			let index = oTable.getSelectedIndex();
			index = index === -1 ? 0 : index;

			const context = oTable.getContextByIndex(index).getObject();
			const cPath = oTable.getContextByIndex(index).getPath();

			const objnrList = Util.getChildren(this._oModel.oData.gantt_rows, cPath).reduce((a, x) => [...a, {
				objnr: x.Objnr,
				resName: x.RES_NAME
			}], []);

			if (context.Type === "ACT" || context.nodes.reduce((a, x) => x.Type === "ACT" || a, false)) {
				this._uiModel.setProperty(
					"/resGantt/allocDisable", false);
			}
			else { this._uiModel.setProperty("/resGantt/allocDisable", true); }

			const resData = data;
			if (context.ALLOCATED_HRS > 0) {
				this._uiModel.setProperty("/resGantt/allocExists", true);
			}
			const allocations = this._oModel.getProperty("/allocations")
				.filter(x => objnrList.find(y => y.objnr === x.Objnr));

			if (allocations.length > 0) {
				resData.forEach(function (row) {
					const all = allocations.find(x => x.Id === row.IDENTIFICATION.padStart(8, "0") && (context.ResName ? x.Identifier === context.ResName :
						true));
					row.SELECT_ROW = all ? true : false;
					if (all && all.OverAllocated) { row.IconColor = constParam.colorModel().ganttResRed; }
					else if (all) { row.IconColor = "#008cff"; }
				});
			}
			else {
				resData.forEach(row => {
					row.SELECT_ROW = false;
				});
			}
			return resData;
		},

		initGantt: function (c, e, d) {
			this._resLoaded(false);
			if (this.oRouter().getHashChanger().getHash() === "resource") {
				this._onRouteMatched();
			}
		},

		onGanttOpen: function (d) {

			if (!d.getProperty("/rows")) { return; } // not loaded

			const oGanttProject = this.byId("GanttProjectSim");
			const oGanttResource = this.byId("GanttResources");

			if (oGanttProject.getTable().getColumns().length === 0) {

				let extraColumn = [];
				extraColumn.push({
					maxLength: "3",
					name: "FILTER",
					"sap:gantt_order": "2",
					"sap:gantt_visible": "true",
					"sap:label": " ",
					type: "Edm.String"
				});

				chartUtil.setTableColumns({
					variant: "RESPLAN_PRJ",
					extraColumns: extraColumn,
					sMetaTable: "NOVECO.UI5_PMWB_SRV.ProjectGanttNode",
					sColumnDataPath: "ganttColumns",
					oTable: this.byId("GanttProjectSimTable"),
					that: this,
					bSaveLayout: true,
					dataModel: this._mainModel
				});

				extraColumn = [];
				extraColumn.push({
					maxLength: "2rem",
					name: "SELECT_ROW",
					"sap:gantt_order": "3",
					"sap:gantt_visible": "true",
					"sap:label": "-",
					type: "Edm.String"
				});

				chartUtil.setTableColumns({
					variant: "RESPLAN_RES",
					extraColumns: extraColumn,
					columnOrder: ["POST1", "FILTER", "SELECT_ROW", "IDENTIFICATION", "EXCEPTION", "AVAILABLE_HRS", "ALLOCATED_HRS",
						"NOT_ALLOCATED_HRS", "RES_NAME", "Status"
					],
					sMetaTable: "NOVECO.UI5_PMWB_SRV.ResourceNode",
					sColumnDataPath: "resourceColumns",
					oTable: this.byId("GanttResourcesTable"),
					that: this,
					bSaveLayout: true,
					dataModel: this._mainModel
				});

			}

			this._uiModel.setProperty("/resGantt/treeView", false);
			this._oFilter = {
				name: false,
				filter: []
			}; //clear filter

			chartUtil.resetChart(oGanttProject);
			chartUtil.resetChart(oGanttResource);

			this.byId("multiSelectBox").setSelectedItems([]);
			this.byId("multiSelectBox").clearFilter();
			this.fnProjFilter();

			this.onReloadSimulation();
		},

		filterButtons: function (bNavigation) {
			const resRows = this._oModel.oData.res_rows;
			const setBtnFilter = (node, filter, applyToParent) => {
				if (!Array.isArray(node.nodes)) {
					return;
				}
				node.nodes.forEach((row) => {
					if (Array.isArray(row.toolTip) && row.toolTip) {
						row.FILTER = row.toolTip.every(x => filter.includes(x));
						if (!applyToParent) {
							setBtnFilter(row, filter);
						}
					}
					if (applyToParent) { setBtnFilter(row, filter, applyToParent); }
				});
			};

			const clearFilter = function (node) {
				if (!Array.isArray(node.nodes)) { return; }
				node.nodes.forEach(function (row) {
					row.FILTER = false;
					clearFilter(row);
				});
			};

			const flatStatus = this._uiModel.getProperty("/resGantt/treeView");

			const oTableGantt = this.byId("GanttProjectSim").getTable();
			const tabIndex = oTableGantt.getSelectedIndex();
			const context = oTableGantt.getContextByIndex(tabIndex);

			const branchContext = context ? {
				nodes: [this._oModel.getProperty(context.getPath())]
			} : this._oModel.oData.gantt_rows;
			const aFilter = this._oFilter.filter;

			if (bNavigation || !this._oFilter.name) {
				clearFilter(this._oModel.oData.gantt_rows);

				if (flatStatus) {
					setBtnFilter(branchContext, aFilter);
					setBtnFilter(resRows, aFilter);
				} else {
					setBtnFilter(branchContext, aFilter);
					resRows.forEach((row) => {
						if (Array.isArray(row.toolTip) && row.toolTip) {
							row.FILTER = row.toolTip.every(x => aFilter.includes(x));
							// row.FILTER = row.toolTip.reduce((acc, filtered, index) => {
							// 	if (index === 0) { acc = aFilter.find(x => x === filtered); }
							// 	if (!acc) { return false; }
							// 	if (aFilter.find(x => x === filtered)) { return true; }
							// }, false);
						}
					});
				}
			}

			if (this._oFilter.name === "proj") {
				if (flatStatus) {
					setBtnFilter(resRows, aFilter);
				} else {
					resRows.forEach((row) => {
						if (Array.isArray(row.toolTip) && row.toolTip) {
							row.FILTER = row.toolTip.every(x => aFilter.includes(x));
							// row.FILTER = row.toolTip.reduce((acc, filtered, index) => {
							// 	if (index === 0) { acc = aFilter.find(x => x === filtered); }
							// 	if (!acc) { return false; }
							// 	if (aFilter.find(x => x === filtered)) { return true; }
							// }, false);
						}
					});
				}
			}
			this._oModel.setProperty("/gantt_rows", this._oModel.oData.gantt_rows);
			this._oModel.setProperty("res_rows", resRows);
		},

		fnProjFilter: function () {
			const filters = this.byId("multiSelectBox").getSelectedItems().reduce((a, x) => [...a, x.getText()], []);
			const activ = filters;
			this._oFilter.proj_filter = filters;

			let oFilter = this.setFilter(activ, "GanttResourcesTable");
			this.byId("GanttResourcesTable").getBinding("rows").filter(oFilter, "Application");
			oFilter = this.setFilter(activ, "GanttProjectSimTable");
			this.byId("GanttProjectSimTable").getBinding("rows").filter(oFilter, "Application");
		},

		resourceFilterToggle: function (oEvent) {
			this.applyResFilter();
		},

		filterCall: function (c, e, event) {

			if (this.oRouter().getHashChanger().getHash() !== "resource") { return; }

			const selected = event.getSource().getBindingContext().getObject().toolTip;
			const activeFilters = this._oFilter.filter.length === 0;

			if (event.getSource().getProperty("pressed")) {

				this._oFilter.filter = [...new Set([...this._oFilter.filter, ...selected])];
			} else {
				this._oFilter.filter = this._oFilter.filter.reduce((acc, row) => {
					if (!selected.find(x => x === row)) { acc.push(row); }
					return acc;
				}, []);
			}

			if (this._oFilter.filter.length !== 0) { this._oFilter.name = event.getSource().getBindingContext().getPath().indexOf("/gantt_rows") === 0 ? "proj" : "res"; }
			else { this._oFilter.name = false; }

			if (activeFilters && this._oFilter.name && this._oFilter.name !== "res") {
				const index = event.getSource().getParent().getIndex();
				this.byId("GanttProjectSim").getTable().setSelectedIndex(index);
			} else {
				this.filterButtons();
				this.applyResFilter();
			}

		},

		applyResFilter: function () {

			this._oFilter.proj_filter = this._oFilter.proj_filter || [];

			const filterApply = this.byId("idResourceFilter").getPressed();
			let activ;
			if (!filterApply) { activ = []; }
			else if (this._oFilter.proj_filter && this._oFilter.proj_filter.length > 0) {
				activ = this._oFilter.proj_filter.reduce((a, row) => {
					if (this._oFilter.filter && this._oFilter.filter.length > 0 && this._oFilter.filter.find(x => x === row)) { a.push(row); }
					else if (this._oFilter.filter && this._oFilter.filter.length === 0) { a.push(row); }
					return a;
				}, []);
			} else { activ = this._oFilter.filter; }

			const res_data = this.selectBoxUpdate(this._oModel.getProperty("/res_data"))
				.filter(x => activ.length === 0 || activ.find(y => y === x.RES_NAME));

			this._oModel.setProperty("/view_flat", res_data);
			this._oModel.setProperty("/view_tree", Util.buildTree(this._oModel.oData.view_flat, "Id", "Parent", "000000"));

			this.setResourceViewMode();
		},

		setResourceViewMode: function (oEvent) {

			const status = this._uiModel.getProperty("/resGantt/treeView");
			if (oEvent) { this._uiModel.setProperty("/resGantt/treeView", status); }

			let viewData;

			if (!status) {
				viewData = this._oModel.getProperty("/view_flat")
					.filter(x => x.RES_NAME || typeof x.RES_NAME === "string")
					.sort(function (a, b) {
						const nameA = a.RES_NAME.toUpperCase(); // ignore upper and lowercase
						const nameB = b.RES_NAME.toUpperCase(); // ignore upper and lowercase
						if (nameA < nameB) {
							return -1;
						}
						if (nameA > nameB) {
							return 1;
						}
						return 0;
					});
			} else {
				viewData = this._oModel.getProperty("/view_tree");
			}
			this._oModel.setProperty("/res_rows", viewData);
		},

		setFilter: function (oActiv, sTreeId) {

			let oFilter = oActiv.reduce((acc, act) => {
				acc.push(new Filter("RES_NAME", sap.ui.model.FilterOperator.EQ, act));
				return acc;
			}, []);
			let filterOn = false;
			if (oFilter.length > 0) {
				filterOn = true;
				oFilter.push(new Filter("RES_NAME", sap.ui.model.FilterOperator.EQ, ""));
				oFilter = new sap.ui.model.Filter({
					filters: oFilter,
					and: false
				});
			}

			if (!this._uiModel.getProperty("/resGantt/treeView") && sTreeId === "GanttResourcesTable") {
				const flatFilter = [];
				if (filterOn) { flatFilter.push(oFilter); }
				flatFilter.push(new Filter("Type", sap.ui.model.FilterOperator.EQ, "PER"));

				oFilter = new sap.ui.model.Filter({
					filters: flatFilter,
					and: true
				});

			}

			return oFilter;
		},

		onPersoRestore: function (oEvent) {
			const id = chartUtil.getPerso(oEvent.getSource().data("FieldName"));
			Util.onPersoRestore(id);
		},

		onChangeMode: function (event) {
			this._oModel.refresh(false);
		},

		onClearSimulation: function () {

			const selIndex = this.byId("GanttProjectSimTable").getSelectedIndex();
			if (selIndex === -1) { return; }

			const cPath = this.byId("GanttProjectSimTable").getContextByIndex(selIndex).getPath();
			const children = Util.getChildren(this._oModel.oData.gantt_rows, cPath);
			const nodeList = children.reduce(function (acc, r) {
				if (r.Type === "ACT") {
					acc.push({
						Objnr: r.Objnr,
						ResName: r.ResName
					});
				}
				return acc;
			}, []);
			Util.setGlobalVar("GCL_SCREEN->LCL_CELEM->DIRTY", "X");
			this._mainModel.callFunction(
				"/deallocateRes", {
				method: "GET",
				urlParameters: {
					parameter: "deallocate_proj",
					nodes: JSON.stringify(nodeList)
				},
				success: (oData, response) => {
					this.getResourceAllocation();
				},
				error: function (oError) { }
			});
		},

		onReloadSimulation: function () {

			if (this.oRouter().getHashChanger().getHash() !== "resource") { return; }
			srvMessages.show("Loading ...");
			this._mainModel.callFunction(
				"/actionResPlan", {
				urlParameters: {
					action: "epm_to_res_sync",
					parameters: ""
				},
				success: (oData) => {
					this._resLoaded(true);
					this._init = true;
					this.getResourceAllocation();
				}
			});

		},

		onAllocateSimulation: function (retDialog = "") {

			if (!this._uiModel.getProperty("/ctrl/edit")) {
				const msg = this.getOwnerComponent().getModel("i18n").getResourceBundle().getText("ChangeToEditMode");
				Util.showMsg(msg, "Information");
				return;
			}

		},

		setAllocationByIndex: function (Objnr, ResNodeKey, ResName, retDialog) {

			this._mainModel.callFunction(
				"/allocateRes", {
				method: "GET",
				urlParameters: {
					resNkey: ResNodeKey,
					objnr: Objnr,
					resName: ResName,
					dialogResponse: retDialog
				},
				success: (oData, response) => {
					if (oData.messageText.length === 0) {
						this.getResourceAllocation();
					} else {
						this.confirmDialog(JSON.parse(oData.messageText));
					}

				},
				error: function (oError) { }
			});

		},

		confirmDialog: function (message) {

			sap.ui.getCore().getMessageManager().removeAllMessages();
			const bCompact = !!this.getView().$().closest(".sapUiSizeCompact").length;

			const dlgData = message;

			const dlgBox = function (msgRow) {
				return new Promise(function (resolve, reject) {
					const msg = msgRow.message.split("|")[0] + "\n" +
						msgRow.message.split("|")[1] + "\n" + msgRow.message.split("|")[2];

					//jQuery.sap.require("sap.m.MessageBox");
					//var MessageBox = sap.m.MessageBox;

					MessageBox.confirm(
						msg, {
						styleClass: bCompact ? "sapUiSizeCompact" : "",
						actions: [MessageBox.Action.YES, MessageBox.Action.NO, MessageBox.Action.CANCEL],
						emphasizedAction: MessageBox.Action.YES,
						onClose: (oAction) => {
							const action = [];
							action.push(oAction);
							action.push(msgRow.name);
							resolve(action);
						}
					}
					);
				});
			};
			const answ = [];
			dlgData.forEach(function (row) {
				answ.push(dlgBox(row));
			});
			Promise.all(answ)
				.then((action) => {
					const retData = [];
					action.forEach((row) => {
						retData.push({
							response: row[0].slice(0, 1) === "Y" ? "X" : " ",
							name: row[1]
						});
					});
					this.onAllocateSimulation(JSON.stringify(retData));
				});
		},

		fnShapeResize: function (oEvent) {

			return;

			// var newTime = oEvent.getParameter("newTime");
			// var oldTime = oEvent.getParameter("oldTime");

			// var sShapeId = oEvent.getParameter("shapeUid");
			// var Objnr = sap.gantt.misc.Utility.parseUid(sShapeId).rowId;
			// var path = sap.gantt.misc.Utility.parseUid(sShapeId).shapeDataName.split("/").slice(0, -2).join("/");

			// this._sIndex = oEvent.getSource().getTable().getRows().find(x => x.getBindingContext().getPath() === path).getIndex();
		},

		allocIconVisible: function (visible) {
			return visible ? true : false;
		},

		fnUndo: function (oEvent) {

			////   gantt replace
			const oChangeData = this.ganttUndo.pop();
			if (oChangeData) {
				this.skipUndo = true;
				this.getView().byId("GanttProject").fireShapeDrop(oChangeData);
			}
			if (this.ganttUndo.length === 0) {
				this.byId("idUndoBtn").setEnabled(false);
			}
		},

		deallocateResources: function (deallocateArray) {
			Util.setGlobalVar("GCL_SCREEN->LCL_CELEM->DIRTY", "X");
			this._mainModel.callFunction(
				"/deallocateRes", {
				method: "GET",
				urlParameters: {
					parameter: "deallocate_res",
					nodes: JSON.stringify(deallocateArray)
				},
				success: (oData, response) => {
					this.getResourceAllocation();
				},
				error: function (oError) { }
			});
		},

		allocateResources: function () {

			const resElement = arguments[0],
				prjElement = arguments[1];

			function findResName() {
				if (!arguments[1].toolTip) { return false; }
				else if (arguments[1].toolTip.length === 1) { return arguments[1].toolTip[0]; }
				const resValue = arguments[1].toolTip.find(x => x === arguments[0].RES_NAME);
				return resValue || false;
			}
			const resName = findResName.call(this, resElement, prjElement);

			if (typeof resName === "string") {

				const resNodeKey = resElement.NodeKey,
					objnr = prjElement.Objnr,
					dialogResponse = arguments[2] ? JSON.stringify(arguments[2]) : "";
				Util.setGlobalVar("GCL_SCREEN->LCL_CELEM->DIRTY", "X");
				this._mainModel.callFunction(
					"/allocateRes", {
					method: "GET",
					urlParameters: {
						resNkey: resNodeKey,
						objnr: objnr,
						dialogResponse: dialogResponse,
						resName: resName.length === 0 ? " " : resName
					},
					success: (oData, response) => {
						this.getResourceAllocation();
					},
					error: function (oError) { }
				});
				return {
					objnr: objnr,
					resName: resName
				};
			}
			return null;
		},

		onDropToProject: function (e) {

			if (!this._uiModel.getProperty("/ctrl/edit")) {
				const msg = this.getOwnerComponent().getModel("i18n").getResourceBundle().getText("ChangeToEditMode");
				Util.showMsg(msg, "Information");
				return;
			}
			this._NoFilter = true;

			const draggedRes = e.getParameter("draggedControl").getRowBindingContext().getObject(); // Resource
			const droppedPrj = e.getParameter("droppedControl").getRowBindingContext().getObject(); // Project

			if (droppedPrj.RES_NAME !== draggedRes.RES_NAME && draggedRes.RES_NAME.length !== 0) {

				if (!this.oApproveDialog) {
					this.oApproveDialog = new Dialog({
						type: DialogType.Message,
						title: Util.resText("T02"), //confirm
						content: new Text({
							text: Util.resText("res-004") + "\n" + draggedRes.POST1 + ": " + draggedRes.RES_NAME + "\n" + droppedPrj.RES_NAME + "?"
						}),
						beginButton: new Button({
							type: ButtonType.Emphasized,
							text: Util.resText("res-003"), // allocate
							press: () => {
								this.allocateResources(draggedRes, droppedPrj, [{
									response: "X",
									name: draggedRes.Name
								}], {});
								this.oApproveDialog.close();
								this.oApproveDialog.destroy();
								this.oApproveDialog = undefined;
							}
						}),
						endButton: new Button({
							text: Util.resText("P29"), //cancel
							press: () => {
								this.oApproveDialog.close();
								this.oApproveDialog.destroy();
								this.oApproveDialog = undefined;
							}
						})
					});
				}

				this.oApproveDialog.open();

			} else { this.allocateResources(draggedRes, droppedPrj); }

		},

		onDragFromResources: function (e) {

			const selectedRes = this.byId("GanttResourcesTable").getSelectedIndices();
			const dragIndex = e.getParameter("dragSession").getDragControl().getIndex();

			if (selectedRes.length === 0) {
				this._NoFilter = true;
				this.byId("GanttResourcesTable").setSelectedIndex(dragIndex);
			}

		},

		fnDraggable: function (bEdit, sType) {
			return bEdit && sType !== undefined;
		},

		fnShapeDrop: function (oEvent) {

			const Objnr = sap.gantt.misc.Utility.parseUid(oEvent.getParameters().lastDraggedShapeUid).rowId;
			const oTableGantt = oEvent.getSource();
			oTableGantt._isDrag = false;
			oTableGantt.removeStyleClass("hideSelect");

			const sShapeId = oEvent.getParameter("lastDraggedShapeUid");
			const newStartDate = oEvent.getParameter("newDateTime");
			const path = sap.gantt.misc.Utility.parseUid(sShapeId).shapeDataName.split("/").slice(0, -2).join("/");

			const row = oEvent.getSource().getTable().getRows().find(x => x.getBindingContext().getPath() === path);

			this._sIndex = row.getIndex();

			this.sendChanges({
				action: "res_shape_change",
				parameters: JSON.stringify({
					additional_action: "setPlfaz",
					Objnr,
					Start: chartUtil.dateToAbap(newStartDate),
					Duration: row.getBindingContext().getObject().DurationScheduled,
					Noalloc: true,
				})

			});

		},

		sendChanges: function (changes) {
			Util.setGlobalVar("GCL_SCREEN->LCL_CELEM->DIRTY", "X");
			this._mainModel.callFunction(
				"/actionResPlan", {
				urlParameters: changes,
				success: (oData) => {
					this.getResourceAllocation();
					this._sIndex = null;
				}
			});
		},

		manageResources: function (oEvent) {

			const selIndex = this.byId("GanttResourcesTable").getSelectedIndex();
			if (selIndex === -1) {
				return;
			}

			const action = oEvent.getSource().data("action");
			const node = this.byId("GanttResourcesTable").getContextByIndex(selIndex).getObject().NodeKey;

			if (action === "addResource") {
				sap.ui.getCore().createComponent({
					name: "com.noveco.ProjectSelectScreen",
					url: "/sap/bc/ui5_ui5/noveco/projectselsrc",
					async: true,
					componentData: {
						startupParameters: {
							loadForm: "personHelp"
						},
					},
					manifest: true
				}).then((oComp) => {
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
							// customData: [new sap.ui.core.CustomData({
							// 	key: 'helpValue',
							// 	writeToDom: false,
							// 	value: 'CN_PERNR'
							// })],

							beginButton: new sap.m.Button({
								text: "OK",
								press: () => {
									const crossData = Fragment.byId("selectScreen", "appContainer").getComponentInstance().getAggregation("rootControl").getController()
										._personList;

									this.selectScreen(crossData, node, action);
									this._selectionScreenDialog.close();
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
								// sap.ui.getCore().getEventBus().unsubscribe("selectScreen", "data", this.selectScreen, this);
								this._selectionScreenDialog.destroy();
								this._selectionScreenDialog = null;
							}
						});
					}
					// sap.ui.getCore().getEventBus().subscribe("selectScreen", "data", this.selectScreen, this);
					this._selectionScreenDialog.open();
					Fragment.byId("selectScreen", "appContainer").setComponent(oComp);
				}).catch(function (oError) {
					jQuery.sap.log.error(oError);
				});
			}
			else {
				if (!this.oApproveDialog) {
					this.oApproveDialog = new Dialog({
						type: DialogType.Message,
						title: Util.resText("T02"),
						content: new Text({
							text: Util.resText("res-022") + ":\n" + this.byId("GanttResourcesTable").getContextByIndex(selIndex).getObject().POST1
						}),
						beginButton: new Button({
							type: ButtonType.Emphasized,
							text: Util.resText("res-022"),
							press: () => {
								this.selectScreen("", node, action);
								this.oApproveDialog.close();
								this.oApproveDialog.destroy();
								this.oApproveDialog = undefined;
							}
						}),
						endButton: new Button({
							text: Util.resText("P29"),
							press: () => {
								this.oApproveDialog.close();
								this.oApproveDialog.destroy();
								this.oApproveDialog = undefined;
							}
						})
					});
				}
				this.oApproveDialog.open();
			}

		},

		selectScreen: function (list, node, action) {

			const urlParameters = {
				action: "resourceManagement",
				parameters: JSON.stringify({
					additional_action: action,
					node_key: node,
					node_keys: [node],
					resources: list
				})
			};

			this._mainModel.callFunction(
				"/actionResPlan", {
				urlParameters,
				success: (oData) => {
					this.getResourceAllocation();
				}
			});
		}

	});

});