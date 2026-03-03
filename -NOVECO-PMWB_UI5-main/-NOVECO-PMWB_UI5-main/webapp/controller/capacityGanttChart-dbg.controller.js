sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/utils/serverMessages",
	"com/noveco/pmwb/utils/ganttChartUtils",
	"sap/ui/model/Filter",
	"sap/ui/core/Fragment",
	"com/noveco/pmwb/utils/jsonDynTable",
	"com/noveco/pmwb/utils/constParam",
	"sap/m/DialogType",
	"sap/m/Button",
	"sap/m/ButtonType",
	"sap/m/Dialog",
	"sap/m/Text"

], function (Controller, Util, srvMessages, chartUtil, Filter, Fragment, dynTable, constParam, DialogType,
	Button, ButtonType, Dialog, Text) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.capacityGanttChart", {

		chartUtil: chartUtil,

		onInit: function () {

			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onCancelGantt, this);
			sap.ui.getCore().getEventBus().subscribe("gantt", "Init", this.initGantt, this);
			sap.ui.getCore().getEventBus().subscribe("gantt", "filter", this.filterCall, this);
			sap.ui.getCore().getEventBus().subscribe("menu", "expendTree", this.appMenuButtons, this);
			sap.ui.getCore().getEventBus().subscribe("gantt", "selectRow", this.allocRowSelected, this);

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
		},

		onCancelGantt: function () {
			const skipList = ["resourceColumns", "resourceColumns", "resnames"];
			Util.resetModel(this._oModel, skipList);
			this._capLoaded(false);
		},

		filterCall: function (c, e, event) {

			if (this.oRouter().getHashChanger().getHash() !== "capacity") {
				return;
			}
			const selected = event.getSource().getBindingContext().getObject().toolTip;
			if (event.getSource().getProperty("pressed")) {
				this._oFilter.filter = [...new Set([...this._oFilter.filter, ...selected])];
			} else {
				this._oFilter.filter = this._oFilter.filter.filter(row => !selected.find(x => x === row));
			}

			if (this._oFilter.filter.length !== 0) { this._oFilter.name = event.getSource().getBindingContext().getPath().indexOf("/gantt_rows") === 0 ? "proj" : "res"; }
			else { this._oFilter.name = false; }

			this.filterButtons();
			this.filterAction();

		},

		appMenuButtons: function (a, eventId, oEvent) {

			if (this.oRouter().getHashChanger().getHash() !== "capacity") { return; }

			switch (eventId) {
				case "PersoRestoreGantt":
					break;
				case "PersoGantt":
					break;
				case "selProfile":
					break;
				case "expendTree":
					if (oEvent.getSource().data().persoId !== "GanttProjectSimTable") {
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

		initGantt: function (c, e, d) {

			if (this.oRouter().getHashChanger().getHash() === "capacity") {
				this._onRouteMatched();
			}
		},

		attachEvents: function () {

			const oProjectGanttChart = this.byId("GanttProjectSim");
			const oProjectGanttTable = oProjectGanttChart.getTable();
			const oRouter = sap.ui.core.UIComponent.getRouterFor(this);
			oRouter.getRoute("capacityGantt").attachPatternMatched(this._onRouteMatched, this);

			// Disable auto scroll on Project Table ( experimental )
			oProjectGanttTable._getDragAndDropExtension()._oDelegate.ondragover = function (oEvent) {
				return;
			};

			oProjectGanttChart.attachShapeMouseEnter(function (event) {

				const shape = event.getParameter("shape");
				event.getSource()._getDragDropExtension().getNumberOfDragObject = function () {
					return "";
				};
				if (!this._isDrag &&
					!shape.getSelected() &&
					shape.getSelectable()) {
					shape.setSelected(true, true);
				}

			}.bind(this));

			oProjectGanttChart.attachDragStart(function (event) {
				this._isDrag = true;
				this.addStyleClass("hideSelect");
			});

			oProjectGanttChart.attachShapePress(function (event) {
				const shape = event.getParameter("shape");
				const context = shape.getBindingContext().getObject();

				if (shape) {
					const isAllocIcon = shape.getShapeId().indexOf("allocIcon") >= 0;
					event.preventDefault();
					this._oModel.setProperty("/elementDetail", context);
					if (isAllocIcon) { this.allocationReport(context); }
					else {
						const index = event.getParameter("shape").getParent().getParent().getIndex();
						this.byId("GanttProjectSimTable").setSelectedIndex(index);
					}
				}
			}.bind(this));

			// zoom changed
			const ganttToolBar = this.byId("resGanttToolbar");

			ganttToolBar.attachZoomStopChange(function (oEvent) {

				chartUtil.syncHorizon(this.byId("GanttResources"));
				const selectedIndex = oProjectGanttTable.getSelectedIndex();
				const index = selectedIndex !== -1 ? selectedIndex : 0;
				const selData = oProjectGanttTable.getContextByIndex(index).getObject();
				const treeShape = selData.treeShape ? selData.treeShape[0] : null;
				const shapeData = selData.selectShape ? selData.selectShape[0] : treeShape;

				const start = shapeData.StartDate;
				const finish = shapeData.FinishDate;
				chartUtil.setVisibleHorison(oProjectGanttChart, start, finish);

			}.bind(this));

		},

		allocationReport: function (shapeData) {

			if (!this._oAllocDialog) {
				Fragment.load({
					name: "com.noveco.pmwb.view.f.ganttAllocationDetails",
					controller: this
				}).then(function (oDialog) {

					this._oAllocDialog = oDialog;
					this._oAllocDialog.setModel(this._oModel);
					this._oAllocDialog.setModel(this._uiModel, "header");

					dynTable.loadTable({
						type: "REPORT_CAP_USED",
						parameter: shapeData.Objnr + "," + shapeData.Arbpl + ",NA",
						hideEmptyFields: true,
						userTemplate: function (sName, fType) {
							return this.allocUserTemplate(sName, fType);
						}.bind(this)
					}, sap.ui.getCore().byId("idAllocationTable"), this)
						.then(function (dynData) {
							sap.ui.getCore().byId("idAllocationTable").setFixedColumnCount(4);
							this._oModel.setProperty("/dynData", dynData);
						}.bind(this));
					this._oAllocDialog.open();
				}.bind(this));
			}
		},

		onProjAllocatedRes: function () {

			const oTableResGantt = this.byId("GanttResourcesTable");
			const index = oTableResGantt.getSelectedIndex();
			if (index === -1) {
				Util.showMsg(Util.i18nText("screen-SelectResource"));
				return;
			}
			const shapeData = {
				name: oTableResGantt.getContextByIndex(index).getObject().Name
			};

			if (!this._oAllocDialog) {
				Fragment.load({
					name: "com.noveco.pmwb.view.f.ganttAllocationDetails",
					controller: this
				}).then(function (oDialog) {

					this._oAllocDialog = oDialog;
					this._oAllocDialog.setModel(this._oModel);
					this._oAllocDialog.setModel(this._uiModel, "header");

					sap.ui.getCore().byId("idAllocationTable").setFixedColumnCount(4);

					dynTable.loadTable({
						type: "CAP_ALLOC_REPORT",
						parameter: shapeData.name, //shapeData.Objnr + ', ,' + shapeData.Type,
						rowPath: "/Allocations",
						skipColumns: ["ARBPL", "ARBPL_NAME", "PLANS_NAME", "WERKS"],
						// hideEmptyFields: true,
						userTemplate: function (sName, fType) {
							return this.allocUserTemplate(sName, fType);
						}.bind(this)
					}, sap.ui.getCore().byId("idAllocationTable"), this)
						.then(function (dynData) {
							this._oModel.setProperty("/dynData", dynData);
						}.bind(this));
					this._oAllocDialog.open();
				}.bind(this));
			}
		},

		allocUserTemplate: function (sName, fType) {
			switch (sName) {
				case "PSPID":
					return new sap.m.ObjectIdentifier({
						title: {
							path: sName
						},
						text: {
							path: "POST1"
						},
					});
				case "IDENTIFICATION":
					return new sap.m.ObjectIdentifier({
						title: {
							path: sName
						},
						text: {
							path: "DESCRIPTION"
						},
					});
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
				case "ARBPL":
				case "ARBPL_NAME":
					return new sap.m.Label({
						text: {
							path: sName,
							type: new sap.ui.model.type.String(),
						},
						wrapping: false,
					});
				default:
					return new sap.m.Label({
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
							}
						}
					});
			}
		},

		closeElementDialog: function () {
			this._oAllocDialog.close();
			this._oAllocDialog.destroy();
			this._oAllocDialog = null;
		},

		_onRouteMatched: function (oEvent) {

			console.log("capacity");

			this.onPageNavigation();
			this._firstLoad = true;

			this._uiModel.setProperty("/ui/sideCurrent", "cap_gantt");
			this._uiModel.setProperty("/ui/btnRecalcVisible", false);
			this._uiModel.setProperty("/resGantt/treeView", false);
			this._uiModel.setProperty("/resGantt/allocIcon", constParam.treeIcon("WC"));
			this._uiModel.setProperty("/resGantt/filterBtnVisible", false);

			const oTableGantt = this.byId("GanttProjectSim");
			oTableGantt.redraw();
			oTableGantt.setSelectionPanelSize("30%");

			const oResTableGantt = this.byId("GanttResources");
			oResTableGantt.redraw();
			oResTableGantt.setSelectionPanelSize("30%");


			Util.backEndFunction({
				action: "ROUTING_TARGET",
				name: "",
				value: "CAP_GANTT"
			});

			this.onGanttOpen(this._treeModel);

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

		onGanttOpen: function (d) {
			if (!d.getProperty("/rows")) {
				return; // not loaded
			}
			const oGanttProject = this.byId("GanttProjectSim");
			const oGanttResource = this.byId("GanttResources");

			if (oGanttProject.getTable().getColumns().length === 0) {

				const extraColumn = [];

				chartUtil.setTableColumns({
					variant: "CAPPLAN_PRJ",
					extraColumns: extraColumn,
					iconSet: "capacity",
					columnOrder: ["POST1", "IDENTIFICATION", "EXCEPTION", "REQUIRED_HRS", "ALLOCATED_HRS", "Status"],
					sMetaTable: "NOVECO.UI5_PMWB_SRV.ProjectGanttNode",
					sColumnDataPath: "ganttColumns",
					oTable: this.byId("GanttProjectSimTable"),
					that: this,
					bSaveLayout: false,
					dataModel: this.getOwnerComponent().getModel("mainModel")
				});

				extraColumn.push({
					name: "SELECT_ROW",
					maxLength: "2rem",
					"sap:gantt_order": "3",
					"sap:gantt_visible": "true",
					"sap:label": "-",
					type: "Edm.String"
				});

				chartUtil.setTableColumns({
					variant: "CAPPLAN_RES",
					extraColumns: extraColumn,
					columnOrder: ["POST1", "SELECT_ROW", "IDENTIFICATION", "EXCEPTION", "AVAILABLE_HRS", "ALLOCATED_HRS",
						"NOT_ALLOCATED_HRS", "Status"
					],
					columnTextCorrection: { POST1: Util.metaText("Arbpl") },
					iconSet: "capacity",
					sMetaTable: "NOVECO.UI5_PMWB_SRV.ResourceNode",
					sColumnDataPath: "resourceColumns",
					oTable: this.byId("GanttResourcesTable"),
					that: this,
					bSaveLayout: true,
					dataModel: this.getOwnerComponent().getModel("mainModel")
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

		onReloadSimulation: function () {
			srvMessages.show("Loading ...");
			this._mainModel.callFunction(
				"/actionCapPlan", {
				urlParameters: {
					action: "epm_to_cap_sync",
					parameters: ""
				},
				success: function (oData) {
					this._capLoaded(true);
					this._init = true;
					this.getResourceAllocation();
				}.bind(this)
			});
		},

		monthDays: function (buper) {
			const year = buper.slice(0, 4);
			const month = buper.slice(4);
			return new Date(year, month, 0).getDate();
		},

		setResourceViewMode: function (oEvent) {
			this.onFlatResource(oEvent);
		},

		onFlatResource: function (oEvent) {
			const status = this._uiModel.getProperty("/resGantt/treeView");
			if (oEvent) {
				this._uiModel.setProperty("/resGantt/treeView", status);
			}
			const viewData = status ? this._oModel.getProperty("/view_tree") : this._oModel.getProperty("/view_flat");
			this._oModel.setProperty("/res_rows", viewData);
			this.resTreeFilter();
		},

		setDisableDeallocateStatus: function () {
			const status = this._oModel.getProperty("/view_flat");
			console.log(status);
		},

		setFilter: function (oActiv, sTreeId) {

			let oFilter = oActiv ? oActiv.map((act) => new Filter("arbpl", sap.ui.model.FilterOperator.EQ, act)) : [];
			let filterOn = false;

			if (oFilter.length > 0) {
				filterOn = true;
				oFilter.push(new Filter("arbpl", sap.ui.model.FilterOperator.EQ, ""));
				oFilter = new sap.ui.model.Filter({
					filters: oFilter,
					and: false
				});
			}

			if (!this._uiModel.getProperty("/resGantt/treeView") && sTreeId === "GanttResourcesTable") {
				const flatFilter = [];
				if (filterOn) { flatFilter.push(oFilter); }
				flatFilter.push(new Filter("Type", sap.ui.model.FilterOperator.EQ, "WC"));

				return new sap.ui.model.Filter({
					filters: flatFilter,
					and: true
				});
			}

			return oFilter;
		},

		onGanttRowSelectionChange: function (oEvent) {

			const userInteration = oEvent.getParameter("userInteraction");

			this._oModel.oData.view_flat = this.selectBoxUpdate();
			this._oModel.oData.view_tree = Util.buildTree(this._oModel.oData.view_flat, "Id", "Parent", "000000");
			this.onFlatResource();

			if (oEvent.getParameters().rowContext) {
				const rowContext = oEvent.getParameters().rowContext.getObject();
				let rowData;
				if (rowContext.projBody) {
					rowData = rowContext.projBody[0];
				} else if (rowContext.allocationShape) {
					rowData = rowContext.allocationShape[0];
				} else {
					rowData = null;
				}

				if (rowData && userInteration) {
					chartUtil.setVisibleHorison(this.byId("GanttProjectSim"), rowData.StartDate, rowData.FinishDate);
				}
				this.onFlatResource();
			}

		},

		fnProjFilter: function () {
			const filters = this.byId("multiSelectBox").getSelectedItems().map(x => x.getText());
			const activ = filters;
			this._oFilter.proj_filter = filters;
			const sTreeId = "GanttProjectSimTable";
			const oFilter = this.setFilter(activ, sTreeId);
			this.byId(sTreeId).getBinding("rows").filter(oFilter, "Application");
			this.resTreeFilter();
		},

		resTreeFilter: function () {
			this._oFilter.proj_filter = this._oFilter.proj_filter || [];
			const activ = this._oFilter.proj_filter && this._oFilter.proj_filter.length ?
				this._oFilter.proj_filter.reduce((a, row) => {
					if (this._oFilter.filter && this._oFilter.filter.length > 0 && this._oFilter.filter.find(x => x === row)) { a.push(row); }
					else if (this._oFilter.filter && this._oFilter.filter.length === 0) { a.push(row); }
					return a;
				}, []) : this._oFilter.filter;
			const oFilter = this.setFilter(activ, "GanttResourcesTable");
			const resTable = this.byId("GanttResourcesTable");
			const resTableBinding = resTable.getBinding("rows");
			resTableBinding.filter(oFilter, "Application");
			const enableUnallocateButton = resTableBinding.filterInfo.aFilteredContexts.some(x => x && this._oModel.getProperty(x.sPath).SELECT_ROW);

			this._uiModel.setProperty("/resGantt/allowDeallocate", enableUnallocateButton);
		},

		allocRowSelected: function (a, b, oEvent) {

			if (this.oRouter().getHashChanger().getHash() !== "capacity") { return; }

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

			const allocation = {
				res_node_keys: nodeKeys,
				objnr: objnr,
				arbpl: prjRow.arbpl ? prjRow.arbpl : prjRow.toolTip.find(x => x === resRow.arbpl)
			};
			this.setSaveDirtyFlag();
			if (oEvent.getParameter("selected")) {

				this._mainModel.callFunction(
					"/actionCapPlan", {
					method: "GET",
					urlParameters: {
						action: "allocCapAlv",
						parameters: JSON.stringify(allocation),
					},
					success: (oData, response) => {
						this.getResourceAllocation();
					},
				});

			} else {
				const deallocateArray = [];
				deallocateArray.push(this._oModel.oData.gantt_rows_data.find(x => x.Name === resRow.Name && x.Objnr === objnr).NodeKey);
				this._mainModel.callFunction(
					"/actionCapPlan", {
					method: "GET",
					urlParameters: {
						action: "deallocCapAlv",
						parameters: JSON.stringify({
							proj_node_keys: deallocateArray
						})
					},
					success: (oData, response) => {
						this.getResourceAllocation();
					},
				});
			}

		},

		onDeallocate: function (oEvent) {
			const oProjTree = this.byId("GanttProjectSimTable");
			const proj_node_keys = [];
			const selectedProj = oProjTree.getSelectedIndices();
			const proj_alv_index = selectedProj.length ? Util.getChildren(this._oModel.oData.gantt_rows, oProjTree.getContextByIndex(selectedProj[0]).getPath())
				.reduce((acc, row) => {
					if (row.Type === "WC_CAP") {
						acc.push(row.IndexRef);
						proj_node_keys.push(row.NodeKey);
					}
					return acc;
				}, []) : [];
			this.setSaveDirtyFlag();
			this._mainModel.callFunction(
				"/actionCapPlan", {
				method: "GET",
				urlParameters: {
					action: oEvent.getSource().data("action"), //'deallocProjCap',
					parameters: JSON.stringify({
						proj_alloc_index: proj_alv_index,
					})
				},
				success: function (oData, response) {
					this.getResourceAllocation();
				}.bind(this),
				error: function (oError) { }
			});
		},

		getResourceAllocation: function () {
			this._visibleRow = this.byId("GanttProjectSimTable").getFirstVisibleRow();
			const oModel = this.getOwnerComponent().getModel("mainModel");
			const fetchData = (sEntitySet, sDataTable, callFunc) => {
				return new Promise((resolve, reject) => {
					oModel.read(sEntitySet, {
						success: (oData) => {
							this._oModel.setProperty("/" + sDataTable, oData.results);
							resolve(callFunc);
						}
					});
				});
			};

			const backFunction = function (sFunction, sDataTable, callFunction, urlParamsOptions) {
				const urlParams = urlParamsOptions || {
					action: "cap_dyn_table",
					parameters: sDataTable === "gantt_alloc" ? "PROJECT_ALLOC" : "RESOURCE_ALLOC"
				};

				return new Promise(
					function (resolve, reject) {
						oModel.callFunction(sFunction, {
							urlParameters: urlParams,
							success: function (oData) {
								if (!oData.actionCapPlan) {
									this._oModel.setProperty("/" + sDataTable, oData.results);
									resolve(callFunction);
									return;
								}
								const dynData = JSON.parse(oData.actionCapPlan.jsonString1)?.map((x, idx) => ({ ...x, INDEX: idx + 1 }));
								const dynCol = JSON.parse(oData.actionCapPlan.jsonString2);
								this._oModel.setProperty("/" + sDataTable, dynData);
								this._oModel.setProperty("/" + sDataTable + "_col", dynCol);

								resolve(callFunction);
							}.bind(this)
						});
					}.bind(this));
			}.bind(this);

			Promise.all([
				fetchData("/ResourceNodeSet", "res_rows_data"),
				fetchData("/ResourceAllocationSet", "res_alloc"),
				fetchData("/ProjectGanttNodeSet", "gantt_rows_data"),
				fetchData("/ProjectGanttAllocationsSet", "proj_allocations"),
				backFunction("/getWbResAllocations", "allocations", null, {
					Objnr: "-",
					Type: "C"
				}),
				backFunction("/actionCapPlan", "gantt_alloc"),
				backFunction("/actionCapPlan", "resource_alv_data", function () {
					srvMessages.hide();
					if (this._oModel.getProperty("/res_rows_data").length === 1) { return; } // no resouce data found

					const allocation = Object.values(this._oModel.oData.gantt_alloc);
					const res_allocations = this._oModel.getProperty("/res_alloc");
					let res_rows = this._oModel.getProperty("/res_rows_data").reduce((acc, row) => {
						row.arbpl = row.IDENTIFICATION;
						row.hideSelect = row.Type !== "WC";
						const refAlvIndex = this._oModel.getProperty("/resource_alv_data").findIndex(r => row.IDENTIFICATION === r.arbpl && +row.Objid ===
							r.objid);
						if (refAlvIndex) { row.IndexRef = refAlvIndex; }

						row.mainBody = [];
						res_allocations
							.filter(r => row.IDENTIFICATION === r.Arbpl && +row.Objid === +r.Objid)
							.forEach(function (alloc_row) {
								alloc_row.StartDate = sap.gantt.misc.Format.abapTimestampToDate(alloc_row.Buper + "01");
								alloc_row.FinishDate = sap.gantt.misc.Format.abapTimestampToDate(alloc_row.Buper + this.monthDays(alloc_row.Buper));
								alloc_row.AvailableHrs = parseFloat(alloc_row.AvailableHrs).toFixed(0);
								alloc_row.AllocatedHrs = parseFloat(alloc_row.AllocatedHrs).toFixed(0);
								alloc_row.NonAllocatedHrs = parseFloat(alloc_row.NonAllocatedHrs).toFixed(0);

								alloc_row.Value = alloc_row.AllocatedHrs / alloc_row.AvailableHrs * 100;
								alloc_row.PercentValue = parseFloat(100 - alloc_row.Value).toFixed(0) + " %";
								alloc_row.PercentValueReverse = parseFloat(alloc_row.Value).toFixed(0) + " %";
								alloc_row.LABEL = parseInt(alloc_row.AvailableHrs - alloc_row.AllocatedHrs, 10);

								if (alloc_row.Value > 100) {
									alloc_row.statusColor = constParam.colorModel().ganttResRed;
								} else if (+alloc_row.AllocatedHrs !== 0) {
									alloc_row.statusColor = constParam.colorModel().ganttResBlue;
								} else {
									alloc_row.statusColor = constParam.colorModel().ganttResGreen;
								}

								const newProgressFinish = new Date((alloc_row.FinishDate.getTime() - alloc_row.StartDate.getTime()) * alloc_row.Value /
									100 + alloc_row.StartDate
										.getTime());

								alloc_row.Middle = new Date(alloc_row.StartDate.getTime() + (alloc_row.FinishDate.getTime() - alloc_row.StartDate.getTime()) /
									2);
								alloc_row.AllocationFinish = newProgressFinish;
								row.mainBody.push(alloc_row);
								row.PlanAllowed = true;

							}.bind(this));
						row.requirements = true;

						acc.push(row);
						return acc;
					}, []);

					const mapResRows = new Map(res_rows?.map(m => [`${m.Type}-${m.Objid}`, m]) || []);
					// Build Project Gantt Data
					let lastNode = Math.max(...this._oModel.getProperty("/gantt_rows_data").reduce(function (acc, row) {
						acc.push(+row.Id);
						return acc;
					}, [])) + 1;

					const gantt_rows = this._oModel.getProperty("/gantt_rows_data").reduce(function (acc, row) {
						if (row.Type === "WC") { return acc; }

						row.treeShape = [{
							StartDate: row.Plfaz,
							FinishDate: row.Plsez,
							Type: row.Type,
							Objnr: row.Objnr,
						}];

						row.selectShape = [{
							StartDate: row.Plfaz,
							FinishDate: row.Plsez,
							AllocExist: false,
							Type: row.Type
						}];

						allocation.filter(x => x.objnr === row.Objnr)
							.sort((a, b) => this.sortArbpl(a, b))
							.forEach((alloc) => {

								if (!alloc.arbpl) { return; }

								row.allocationShape = [];
								row.reqShape = [];
								row.textShape = [];
								const limits = {
									start: chartUtil.dateToAbap(row.Plfaz).slice(0, 6),
									finish: chartUtil.dateToAbap(row.Plsez).slice(0, 6)
								};
								const keys = Object.keys(alloc).filter(x => !isNaN(+x));
								if (keys) {
									const a = [];
									const b = [];
									keys.forEach(key => {

										const getDate = (sBuper, node, isStart) => {

											let date = isStart ? new Date().setFullYear(sBuper.slice(0, 4), +sBuper.slice(4) - 1, 1) : new Date().setFullYear(
												sBuper.slice(0, 4), +sBuper.slice(4), 0);
											if (node && isStart && date < node.Plfaz.getTime()) {
												date = node.Plfaz.getTime();
											} else if (node && !isStart && date > node.Plsez.getTime()) { date = node.Plsez.getTime(); }
											return new Date(date);
										};

										const abapColor = (oColorCode) => {
											const col = oColorCode.col ? oColorCode.col : "0";
											const inv = oColorCode.inv ? oColorCode.inv : "0";
											const int = oColorCode.inv ? oColorCode.int : "0";
											const color = col + inv + int;
											switch (color) {
												case "600":
													return "sapUiChartPaletteSemanticBadLight3"; //"#FF988C"; //red
												case "501":
													return "#6bad66"; //dark green
												case "500":
													return "sapUiChartPaletteSemanticGoodLight3"; //"#73e368"; //green
												case "300":
													return "sapUiChartPaletteSemanticCriticalLight3"; //"#f0e269"; //yellow

											}
											return "#6bad66";
										};

										const color = alloc.colorcell.find(x => x.fname === key).color;

										if (key >= limits.start && key <= limits.finish) {

											const shape = {
												Objnr: row.Objnr,
												Type: row.Type,
												StartDate: getDate(key, row, true),
												FinishDate: getDate(key, row),
												utilizationColor: abapColor(color)
											};

											const text = {
												Objnr: row.Objnr,
												Type: row.Type,
												MiddleDate: new Date(new Date().setFullYear(key.slice(0, 4), key.slice(4) - 1, 15)),
												AllocText: alloc[key],
											};
											a.push(shape);
											b.push(text);
										}

										row.reqShape.push({
											Objnr: row.Objnr,
											Type: row.Type,
											StartDate: getDate(key, null, true),
											FinishDate: getDate(key),
											utilizationColor: abapColor(color) // "sapUiChartPaletteSemanticBadLight3"
										});

									});

									const nodeRequired = {};
									this._oModel.oData.proj_allocations
										.filter(x => x.Objnr === row.Objnr && x.Arbpl === alloc.arbpl)
										.forEach((period) => {
											nodeRequired.REQUIRED_HRS = nodeRequired.REQUIRED_HRS ? +nodeRequired.REQUIRED_HRS + +period.RequiredHrs :
												+period.RequiredHrs;
											nodeRequired.ALLOCATED_HRS = nodeRequired.ALLOCATED_HRS ? +nodeRequired.ALLOCATED_HRS + +period.AllocatedHrs :
												+period.AllocatedHrs;
											nodeRequired.NOT_ALLOCATED_HRS = nodeRequired.NOT_ALLOCATED_HRS ? +nodeRequired.NOT_ALLOCATED_HRS + +period.NonAllocatedHrs :
												+period.NonAllocatedHrs;
										});
									if (alloc.arbpl) {
										const node = {
											Id: lastNode.toString().padStart(6, "0"),
											NodeKey: (lastNode + 1).toString().padStart(11, " "),
											IndexRef: alloc.INDEX,
											Parent: row.Id,
											Objnr: row.Objnr,
											Type: "WC_CAP",
											POST1: mapResRows.get(`WC-${alloc.objid}`)?.POST1 || "ANY",
											// res_rows.filter(r => r.Type === "WC").find(x => x.Objid === alloc.objid?.toString() && x.arbpl === alloc.arbpl)?.POST1 || "ANY",
											IDENTIFICATION: alloc.arbpl ? alloc.arbpl : "ANY",
											arbpl: alloc.arbpl,
											REQUIRED_HRS: parseFloat(nodeRequired.REQUIRED_HRS).toFixed(0),
											ALLOCATED_HRS: parseFloat(nodeRequired.ALLOCATED_HRS).toFixed(0),
											NOT_ALLOCATED_HRS: nodeRequired.NOT_ALLOCATED_HRS,
											allocationShape: a,
											textShape: b,
											selectShape: [{
												StartDate: row.Plfaz,
												FinishDate: row.Plsez,
												AllocExist: parseFloat(nodeRequired.ALLOCATED_HRS) > 0 ? true : false,
												Type: "WC_CAP",
												Objnr: row.Objnr,
												Arbpl: alloc.arbpl
											}]
										};

										lastNode++;
										acc.push(node);
									}

								}
							});
						acc.push(row);
						return acc;
					}.bind(this), []);

					const fillTooltip = (flatData) => {
						const arbpl_list = [];
						flatData.forEach((dataRow, index, oData) => {
							if (dataRow.arbpl) {
								arbpl_list.push(dataRow.arbpl);
								const get_parent = (row, arbpl) => {
									if (Array.isArray(row.toolTip)) {
										row.toolTip.push(arbpl);
									} else {
										row.toolTip = [arbpl];
									}
									row.toolTip = [...new Set(row.toolTip)];
									const parentNode = oData.find(x => x.Id === row.Parent);
									if (!parentNode || parentNode.Id === row.Id) { return; }
									get_parent(parentNode, arbpl);
								};
								get_parent(dataRow, dataRow.arbpl.length !== 0 ? dataRow.arbpl : "");
							}
						});
						return [...new Set(arbpl_list)].reduce((a, x) => [...a, {
							Name: x
						}], []);
					};

					fillTooltip(res_rows);
					this._oModel.setProperty("/arbpl", fillTooltip(gantt_rows));
					this._oModel.setProperty("/gantt_rows", Util.buildTree(gantt_rows, "Id", "Parent", "000000"), false);
					res_rows = this.selectBoxUpdate(res_rows);
					this._oModel.setProperty("/view_flat", res_rows.sort((a, b) => this.sortArbpl(a, b)));
					this._oModel.setProperty("/view_tree", Util.buildTree(res_rows, "Id", "Parent", "000001"));
					this.onFlatResource();

					this._checkTotalHorizonScope();

					if (this._visibleRow) {
						this.byId("GanttProjectSimTable").setFirstVisibleRow(this._visibleRow);
						this._visibleRow = null;
					}

				}.bind(this))
			])
				.then(function (actionList) {
					actionList.forEach(function (action) {
						if (action) { action(); }
					});
				});
		},

		_checkTotalHorizonScope: function () {

			const oGanttContainer = this.byId("capGanttContainer");
			if (this._init) { oGanttContainer.getGanttCharts().forEach(x => chartUtil.totalHorizonUpdate(x, this._oModel.getProperty("/proj_flat"), this._init)); }
			else { chartUtil.totalHorizonUpdate(oGanttContainer.getGanttCharts()[0], this._oModel.getProperty("/proj_flat"), this._init); }
			this._init = false;
		},

		selectBoxUpdate: function (data) {
			const oTableGantt = this.byId("GanttProjectSim");
			const oTable = oTableGantt.getTable();
			const index = oTable.getSelectedIndex() === -1 ? 0 : oTable.getSelectedIndex();
			const context = oTable.getContextByIndex(index).getObject();
			const cPath = oTable.getContextByIndex(index).getPath();

			const objnrList = Util.getChildren(this._oModel.oData.gantt_rows, cPath).reduce((a, x) => [...a, {
				objnr: x.Objnr,
				arbpl: x.arbpl
			}], []);

			if (context?.arbpl || (context?.nodes?.reduce((a, x) => x.arbpl || a, false))) { this._uiModel.setProperty("/resGantt/allocDisable", false); }
			else { this._uiModel.setProperty("/resGantt/allocDisable", true); }

			const resData = data || this._oModel.getProperty("/view_flat");

			if (context.ALLOCATED_HRS > 0) {
				this._uiModel.setProperty("/resGantt/allocExists", true);
				const allocations = this._oModel.getProperty("/allocations")
					.filter(x => objnrList.find(y => y.objnr === x.Objnr));

				if (allocations.length > 0) {
					resData.forEach(row => {
						row.SELECT_ROW = !!allocations.find(x => x.Identifier === row.IDENTIFICATION);
					});
				} else {
					resData.forEach(row => {
						row.SELECT_ROW = false;
					});
				}

			} else {
				resData.forEach(row => {
					row.SELECT_ROW = false;
				});
				this._uiModel.setProperty("/resGantt/allocExists", false);
			}

			this._oFilter.filter = context?.toolTip ? context.toolTip : ["A_B_C_D_E_F"];
			this._oFilter.proj_filter = this._oFilter.proj_filter || [];
			this.resTreeFilter();

			return resData;
		},

		sortArbpl: function (a, b) {
			const nameA = a.arbpl ? a.arbpl.toUpperCase() : ""; // ignore upper and lowercase
			const nameB = b.arbpl ? b.arbpl.toUpperCase() : ""; // ignore upper and lowercase
			if (nameA < nameB) {
				return -1;
			}
			if (nameA > nameB) {
				return 1;
			}
			return 0;
		},

		onAllocateSimulation: function () {

			const retDialog = "";

			if (!this._uiModel.getProperty("/ctrl/edit")) {
				const msg = this.getOwnerComponent().getModel("i18n").getResourceBundle().getText("ChangeToEditMode");
				Util.showMsg(msg, "Information");
				return;
			}

			const oProjTree = this.byId("GanttProjectSimTable"),
				oResTree = this.byId("GanttResourcesTable"),
				projAllocIndex = oProjTree.getContextByIndex(oProjTree.getSelectedIndex()).getObject().IndexRef;

			if (!projAllocIndex || oResTree.getSelectedIndices().length === 0 ||
				oProjTree.getContextByIndex(oProjTree.getSelectedIndex()).getObject().Type !== "WC_CAP") { return; }

			// var wbsInScope = null;

			// if (wbsInScope) {
			// 	Util.showMsg(wbsInScope + " " + this.getOwnerComponent().getModel("i18n").getResourceBundle().getText("notAllocationCell"),
			// 		"Information");
			// 	return;
			// }

			const oResIndexReferences = oResTree.getSelectedIndices().reduce(function (acc, index) {
				const refIndex = oResTree.getContextByIndex(index).getObject().IndexRef;
				if (refIndex) { acc.push(refIndex); }
				return acc;
			}, []);

			const oResNodeKeyReferences = oResTree.getSelectedIndices().reduce(function (acc, index) {
				const nodeKey = oResTree.getContextByIndex(index).getObject().NodeKey;
				if (nodeKey) { acc.push(nodeKey); }
				return acc;
			}, []);

			this.setAllocationByIndex(JSON.stringify({
				proj_alloc_index: [projAllocIndex],
				res_alloc_index: oResIndexReferences,
				res_node_keys: oResNodeKeyReferences,
				dialog: retDialog
			}));

		},

		setAllocationByIndex: function (JSONstring) {
			this._mainModel.callFunction(
				"/actionCapPlan", {
				method: "GET",
				urlParameters: {
					action: "allocCapacity",
					parameters: JSONstring,
				},
				success: function (oData, response) {
					this.getResourceAllocation();
					this.byId("GanttProjectSimTable").clearSelection();
					this.byId("GanttResourcesTable").clearSelection();
				}.bind(this),
				error: function (oError) { }
			});
		},

		onDropToProject: function (e) {
			if (!this._uiModel.getProperty("/ctrl/edit")) {
				const msg = this.getOwnerComponent().getModel("i18n").getResourceBundle().getText("ChangeToEditMode");
				Util.showMsg(msg, "Information");
				return;
			}

			const draggedRes = e.getParameter("draggedControl").getRowBindingContext().getObject(); // Resource
			const droppedPrj = e.getParameter("droppedControl").getRowBindingContext().getObject(); // Project

			if (!droppedPrj.toolTip.includes(draggedRes.arbpl)) {
				const msg = `${Util.resText("res-060")} ${draggedRes.arbpl} ${Util.resText("res-056")}`;
				Util.showMsg(msg, "Information");
				return;
			}

			const allocation = {
				res_node_keys: [draggedRes.NodeKey],
				objnr: droppedPrj.Objnr,
				arbpl: draggedRes.arbpl
			};
			this.setSaveDirtyFlag();
			this._mainModel.callFunction(
				"/actionCapPlan", {
				method: "GET",
				urlParameters: {
					action: "allocCapAlv",
					parameters: JSON.stringify(allocation),
				},
				success: (oData, response) => {
					this.getResourceAllocation();
				},
			});
			const index = e.getParameter("dragSession").getDropControl().getIndex();
			this._NoFilter = true;
			this.byId("GanttProjectSimTable").setSelectedIndex(index);
		},

		onDragFromResources: function (e) {

			const selectedRes = this.byId("GanttResourcesTable").getSelectedIndices();
			const dragIndex = e.getParameter("dragSession").getDragControl().getIndex();

			if (selectedRes.length === 0) {
				this._NoFilter = true;
				this.byId("GanttResourcesTable").setSelectedIndex(dragIndex);
			}
		},

		fnShapeResize: function (oEvent) {

			const newTime = oEvent.getParameter("newTime");
			const sShapeId = oEvent.getParameter("shapeUid");
			const Objnr = sap.gantt.misc.Utility.parseUid(sShapeId).rowId;
			const path = sap.gantt.misc.Utility.parseUid(sShapeId).shapeDataName.split("/").slice(0, -2).join("/");

			this._sIndex = oEvent.getSource().getTable().getRows().find(x => x.getBindingContext().getPath() === path).getIndex();
			this.sendChanges({
				action: "cap_shape_change",
				parameters: JSON.stringify({
					additional_action: "duration_shape_resize",
					Objnr: Objnr,
					finish: chartUtil.dateToAbap(newTime[1]),
					start: chartUtil.dateToAbap(newTime[0]),
					// Duration: oData.getDuration.decimal,
					AutoReschedule: false,
					NoGap: false,
					Noalloc: true
				})
			});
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
				action: "cap_shape_change",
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
			this.setSaveDirtyFlag();
			this._mainModel.callFunction(
				"/actionCapPlan", {
				urlParameters: changes,
				success: function (oData) {
					this.getResourceAllocation();
					this._sIndex = null;
				}.bind(this)
			});
		},

		manageResources: function (oEvent) {

			const selIndex = this.byId("GanttResourcesTable").getSelectedIndex();
			if (selIndex === -1) { return; }

			const action = oEvent.getSource().data("action");
			const context = this.byId("GanttResourcesTable").getContextByIndex(selIndex).getObject();
			const node = context.NodeKey;

			if (action === "addResource") {
				sap.ui.getCore().createComponent({
					name: "com.noveco.ProjectSelectScreen",
					url: "/sap/bc/ui5_ui5/noveco/projectselsrc",
					async: true,
					componentData: {
						startupParameters: {
							werks: this._oModel.oData.res_rows_data.find(x => x.Type === "WRK").IDENTIFICATION,
							loadForm: "workCenterHelp",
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
							// customData: [new sap.ui.core.CustomData({
							// 	key: 'helpValue',
							// 	writeToDom: false,
							// 	value: 'CN_WC'
							// })],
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
					sap.ui.getCore().getEventBus().subscribe("selectScreen", "data", this.selectScreen, this);
					this._selectionScreenDialog.open();
					Fragment.byId("selectScreen", "appContainer").setComponent(oComp);
				}.bind(this)).catch(function (oError) {
					jQuery.sap.log.error(oError);
				});
			}
			else {
				if (!this._oApproveDialog) {
					this._oApproveDialog = new Dialog({
						type: DialogType.Message,
						title: Util.resText("T02"),
						content: new Text({
							text: Util.resText("res-022") + ":\n" + this.byId("GanttResourcesTable").getContextByIndex(selIndex).getObject().POST1
						}),
						beginButton: new Button({
							type: ButtonType.Emphasized,
							text: Util.resText("res-022"),
							press: function () {
								this.selectScreen("", node, action);
								this._oApproveDialog.close();
								this._oApproveDialog.destroy();
								this._oApproveDialog = undefined;
							}.bind(this)
						}),
						endButton: new Button({
							text: Util.resText("P29"),
							press: function () {
								this._oApproveDialog.close();
								this._oApproveDialog.destroy();
								this._oApproveDialog = undefined;
							}.bind(this)
						})
					});
				}
				this._oApproveDialog.open();
			}
		},

		allocIconVisible: function (visible) {
			return visible ? true : false;
		},

		fnTimeConverter: function (sTimestamp) {
			return new sap.gantt.misc.Format.abapTimestampToDate(sTimestamp);
		},

		selectScreen: function (a, b, data) {

			sap.ui.getCore().getEventBus().unsubscribe("selectScreen", "data", this.selectScreen, this);

			if (this._selectionScreenDialog) {
				this._selectionScreenDialog.close();
				this._selectionScreenDialog.destroy();
				this._selectionScreenDialog = null;
			}

			const urlParameters = {
				action: "resourceManagement",
				parameters: JSON.stringify({
					additional_action: typeof data === "object" ? "addResource" : data,
					node_keys: typeof data === "object" ? "" : [b],
					arbpl: data.Arbpl,
					werks: data.Werks
				})
			};

			this._mainModel.callFunction(
				"/actionCapPlan", {
				urlParameters,
				success: function (oData) {
					this.getResourceAllocation();
				}.bind(this)
			});
		},

		onGanttRowSelectionChangeRes: function (oEvent) {
			const index = oEvent.getSource().getSelectedIndices();
			if (index.length > 0) {
				this._uiModel.setProperty("/resGantt/enableDelMng", true);
				const context = oEvent.getSource().getContextByIndex(index[0]).getObject();
				if (context.Type === "WRK") { this._uiModel.setProperty("/resGantt/enableMng", true); }
				return;
			}
			this._uiModel.setProperty("/resGantt/enableMng", false);
			this._uiModel.setProperty("/resGantt/enableDelMng", false);
		}

	});

});