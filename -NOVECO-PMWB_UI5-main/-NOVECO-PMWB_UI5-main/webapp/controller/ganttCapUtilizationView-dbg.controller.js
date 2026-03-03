sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/utils/serverMessages",
	"com/noveco/pmwb/utils/ganttChartUtils",
	"com/noveco/pmwb/utils/constParam",
	"sap/ui/model/Filter",
	"sap/gantt/misc/Format",
	"sap/ui/core/Fragment",
	"com/noveco/pmwb/utils/jsonDynTable",
	"com/noveco/pmwb/custom/Text"

], function (Controller, Util, srvMessages, chartUtil, constParam, Filter, Format, Fragment, dynTable, Text) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.ganttUtilizationView", {

		onInit: function () { },

		constructor: function (oArg) {
			// sap.ui.getCore().getEventBus().subscribe("gantt", "selectRow", this.selectRow, this);
			sap.ui.getCore().getEventBus().subscribe("ganttTree", "total_horizon_update", this.horizonUpdate, this);

			this._parent = oArg;
			return Controller.call(this);
		},

		destroy: function () {
			// sap.ui.getCore().getEventBus().unsubscribe("gantt", "selectRow", this.selectRow, this);
			sap.ui.getCore().getEventBus().unsubscribe("ganttTree", "total_horizon_update", this.horizonUpdate, this);
		},

		projectRowSelected: function (sObjnr, wrkCentre, sPath) {

			this._objnr = sObjnr;
			this._path = sPath;

			if (!this._fragment.getTable()) { return; }

			this._fragment.getTable().clearSelection();
			this._oModel.setProperty("/reportBtn", false);
			this._oModel.setProperty("/res_rows", this.buildChart(wrkCentre), false);

		},

		fnResNameSelectChange: function () {

			const selectedKey = sap.ui.core.Fragment.byId("capChart", "idCapNameSelect").getSelectedKey();
			const res_name = selectedKey === this._fragment.getModel("i18n").getResourceBundle().getText("C08") ? null : selectedKey;
			this._wrkCentreSave = res_name;
			const res_rows = this.buildChart(res_name);
			this._oModel.setProperty("/res_rows", res_rows, false);

			this.changeRowHeight();
		},

		selectRow: function (oEvent) {

			const selRow = oEvent.getSource().getBindingContext().getObject();
			const arbpl = sap.ui.core.Fragment.byId("capChart", "idCapNameSelect").getSelectedKey();

			this._wrkCentreSave = arbpl === this._fragment.getModel("i18n").getResourceBundle().getText("C08") ? null : arbpl;

			let nodeKeys;
			let objnr;
			const hasChildren = selRow.nodes && selRow.nodes.length > 0;

			if (hasChildren) {
				nodeKeys = selRow.nodes.reduce(function (acc, row) {
					acc.push(row.NODE_KEY);
					return acc;
				}, []);
				objnr = selRow.OBJNR;
			} else {
				nodeKeys = [selRow.NODE_KEY];
				objnr = selRow.LINK_OBJNR;
			}

			if (oEvent.getParameter("selected")) {

				const allocation = {
					res_node_keys: nodeKeys,
					objnr: objnr,
					arbpl: selRow.IDENTIFICATION
				};

				this._mainModel.callFunction(
					"/actionCapPlan", {
					method: "GET",
					urlParameters: {
						action: "allocCapAlv",
						parameters: JSON.stringify(allocation),
					},
					success: function (oData, response) {
						sap.ui.getCore().getEventBus().publish("gantt", "refreshTree", {
							res_name: selRow.ARBPL
						});
						this.setSaveDirtyFlag();
						this.getResourceAllocation();
					}.bind(this),
					error: function (oError) { }
				});

			} else {

				const deallocateArray = [];
				if (hasChildren) {
					selRow.nodes.forEach(function (row) {
						deallocateArray.push(this._oModel.oData.PROJECT_TREE_ALLOCATION.find(x => x.NAME === row.NAME && x.OBJNR === row.LINK_OBJNR).NODE_KEY);
					}.bind(this));
				} else {
					deallocateArray.push(this._oModel.oData.PROJECT_TREE_ALLOCATION.find(x => x.NAME === selRow.NAME && x.OBJNR === selRow.LINK_OBJNR)
						.NODE_KEY);
				}

				this._mainModel.callFunction(
					"/actionCapPlan", {
					method: "GET",
					urlParameters: {
						action: "deallocProjTree", //'deallocCapAlv',
						parameters: JSON.stringify({
							res_node_keys: deallocateArray
						}),
					},
					success: (oData, response) => {
						sap.ui.getCore().getEventBus().publish("gantt", "refreshTree", {
							res_name: selRow.ARBPL
						});
						this.setSaveDirtyFlag();
						this.getResourceAllocation();
					},
				});
			}

		},

		rowSelectionChange: function (oEvent) {
			const oTableResGantt = this._fragment.getTable();
			const index = oTableResGantt.getSelectedIndex();
			return index === -1 ? this._oModel.setProperty("/reportBtn", false) : this._oModel.setProperty("/reportBtn", true);
		},

		horizonUpdate: function (a, b, horizon) {
			this._fragment.getAxisTimeStrategy().setTotalHorizon(horizon);
		},

		getData: function (context) {
			this._oModel = this._parent._oModel;
			this._treeModel = this._parent._treeModel;
			this._uiModel = this._parent._uiModel;
			this._mainModel = this._parent.mainModel();
			this._fragment = this._parent._capFragment;

			this._objnr = context.getObject().Objnr;
			this._path = context.getPath();
			this._wrkCentreSave = null;

			chartUtil.syncHorizon(this._fragment);
			chartUtil.setTableBinding("/res_rows", this._fragment.getTable(), 1);

			const extraColumns = [];
			extraColumns.push({
				maxLength: "2rem",
				name: "SELECT_ROW",
				"sap:gantt_order": "2",
				"sap:gantt_visible": "true",
				"sap:label": "-",
				type: "Edm.String"
			});
			extraColumns.push({
				maxLength: "5rem",
				name: "ARBPL",
				"sap:gantt_order": "2",
				"sap:gantt_visible": "true",
				"sap:label": Util.metaText("Arbpl"),
				type: "Edm.String"
			});

			chartUtil.setTableColumns({
				variant: "RESPLAN_CAP",
				extraColumns,
				labelReplace: {
					POST1: this._mainModel.getMetaModel().getODataEntityType("NOVECO.UI5_PMWB_SRV.ProjectNode").property.find(x => x.name ===
						"ProjId")["sap:label"]
				},
				columnOrder: ["POST1", "ARBPL", "SELECT_ROW", "EXCEPTION", "AVAILABLE_HRS", "ALLOCATED_HRS", "NOT_ALLOCATED_HRS"],
				sMetaTable: "NOVECO.UI5_PMWB_SRV.ResourceNode",
				sColumnDataPath: "resourceColumns",
				oTable: this._fragment.getTable(),
				that: this._parent,
				bSaveLayout: false,
				dataModel: this._mainModel,
				isUtilization: true
			});

			this._fragment.getTable().attachToggleOpenState(function (oEvent) {
				this.changeRowHeight();
			}.bind(this));

			this._fragment.getTable().expandToLevel(1);

			this.pressButton();
		},

		_capLoaded: function (value) {
			if (value) {
				this._treeModel.setProperty("/capLoaded", value);
			}
			return this._treeModel.getProperty("/capLoaded");
		},

		pressButton: function (isRefresh) {

			this._fragment.setBusy(true);

			if (isRefresh) {
				if (!this._capLoaded()) { this._capLoaded(true); }
				this.getResourceAllocation(this._wrkCentreSave);
			} else {
				this._mainModel.callFunction(
					"/actionCapPlan", {
					urlParameters: {
						action: "epm_to_cap_sync",
						parameters: ""
					},
					success: function (oData) {
						if (!this._capLoaded()) { this._capLoaded(true); }
						this.getResourceAllocation(this._wrkCentreSave);
					}.bind(this)
				});
			}
		},

		monthDays: function (buper) {
			const year = buper.slice(0, 4);
			const month = buper.slice(4);
			return new Date(year, month, 0).getDate();
		},

		getResNameScope: function () {

		},

		buildChart: function (wrkCentre) {
			const treeData = this._oModel.getProperty("/PROJECT_TREE_ALLOCATION");

			if (!this._objnr) {
				this._objnr = treeData.find(x => x.TYPE === "PD").OBJNR;
				this._path = "/rows/nodes/0";
			}

			const children = Util.getChildren(this._oModel.getProperty("/rows"), this._path).reduce((acc, row) => {
				if (!row.PlanAllowed) { return acc; }
				const summary_line = this._oModel.oData.PROJECT_TREE_ALLOCATION.find(x => x.OBJNR === row.Objnr && x.REQUIRED_BY_PERIOD);
				if (summary_line) {
					summary_line.strDate = row.Plfaz ? chartUtil.dateToAbap(row.Plfaz).slice(6) : undefined;
					summary_line.finDate = row.Plsez ? chartUtil.dateToAbap(row.Plsez).slice(6) : undefined;
					summary_line.strBuper = row.Plfaz ? chartUtil.dateToAbap(row.Plfaz).slice(0, 6) : undefined;
					summary_line.finBuper = row.Plsez ? chartUtil.dateToAbap(row.Plsez).slice(0, 6) : undefined;
					acc.push(summary_line);
				}

				return acc;
			}, []);
			return this.MultiRowInfo(children, wrkCentre);
		},

		MultiRowInfo: function (summary_lines, wrkCentre) {
			const filterWrkCentre = this._wrkCentreSave || wrkCentre;
			let out = [];
			const fldNameAll = this._fragment.getModel("i18n").getResourceBundle().getText("C08");
			let resList = [fldNameAll];

			const periods = this._oModel.oData.PERIODS_IN_SCOPE.map((row) => ({ BUPER: row.BUPER.toString() }));
			const limits = periods.length ? {
				min: Format.abapTimestampToDate(periods[0]?.BUPER + "01"),
				max: Format.abapTimestampToDate(periods[periods.length - 1].BUPER + this.monthDays(periods[periods.length - 1].BUPER))
			} : {};
			summary_lines.forEach((sumLine) => {

				let wrkCentres = sumLine.REQUIRED_BY_PERIOD.map(row => row.ARBPL);
				wrkCentres = [...new Set(wrkCentres)];
				resList = resList.concat(wrkCentres);

				if (filterWrkCentre && wrkCentres) {
					wrkCentres = wrkCentres.filter(x => x === filterWrkCentre);
				}

				const availableHrs = (BUPER, arbpl) => {
					if (!sumLine.ALLOCATION) { return 0; }
					const filteredData = sumLine.ALLOCATION.reduce(function (acc, row) {
						return row.BUPER === BUPER && row.ARBPL === arbpl ? acc + row.ALLOC : acc;
					}, 0);
					return filteredData;
				};

				out = wrkCentres.reduce((acPer, arbpl) => {
					const outPeriods = sumLine ? periods.reduce((acc, row) => {
						const required = sumLine.REQUIRED_BY_PERIOD.find(x => x.BUPER === row.BUPER.toString() && (x.ARBPL === arbpl || !x.ARBPL?.length));

						const aStr = sumLine.strBuper && sumLine.strBuper === row.BUPER ? row.BUPER + sumLine.strDate : false;
						const aFin = sumLine.finBuper && sumLine.finBuper === row.BUPER ? row.BUPER + sumLine.finDate : false;
						const perLine = {
							Buper: row.BUPER,
							AvailableHrs: availableHrs.call(this, row.BUPER, arbpl),
							start: Format.abapTimestampToDate(aStr ? aStr : row.BUPER + "01"),
							end: Format.abapTimestampToDate(aFin ? aFin : row.BUPER + this.monthDays(row.BUPER))
						};
						const fillLine = (buper, start, end) => {
							return {
								Buper: buper,
								RequiredHrs: 0,
								AvailableHrs: 0,
								start: start,
								end: end
							};
						};

						if (required) {
							perLine.RequiredHrs = required.REQUIRED_HRS;
							perLine.middle = this.fnMiddle(Format.abapTimestampToDate(row.BUPER + "01"));
							perLine.MEINH = required.MEINH;
						} else { perLine.RequiredHrs = 0; }
						perLine.label = parseInt(perLine.AvailableHrs, 10) + "/" + parseInt(perLine.RequiredHrs, 10) + " " + perLine.MEINH;

						if (aStr) {
							acc.push(fillLine(row.BUPER + "S", Format.abapTimestampToDate(row.BUPER + "01"), new Date(Format.abapTimestampToDate(
								aStr).setDate(Format.abapTimestampToDate(aStr).getDate() - 1))));
						}

						acc.push(perLine);

						if (aFin) {
							acc.push(fillLine(row.BUPER + "F", new Date(Format.abapTimestampToDate(aFin).setDate(Format.abapTimestampToDate(
								aFin).getDate() +
								1)), Format.abapTimestampToDate(row.BUPER + this.monthDays(row.BUPER))));
						}

						return acc;
					}, []) : [];

					acPer.push({
						OBJNR: sumLine.OBJNR,
						IDENTIFICATION: sumLine.IDENTIFICATION,
						Type: sumLine.TYPE,
						ARBPL: arbpl,
						periods: outPeriods,
						nodes: this.resource_info(arbpl, sumLine.OBJNR)
					});
					return acPer;
				}, out);
			});

			const detailView = out.length > 1 ? false : true;

			const header = {
				nodes: out.reduce(function (acc, row) {
					if (!row.ARBPL || row.ARBPL === "") { return acc; }

					const ALLOCATED = row.periods.reduce((a, r) => {
						return r.AvailableHrs ? a + +r.AvailableHrs : a;
					}, 0);

					const AVAILABLE = row.nodes.reduce((a, r) => a + r.AVAILABLE_HRS, 0);
					const ABP = this._oModel.oData.RES_TREE_ALLOCATION.find(x => x.IDENTIFICATION === row.ARBPL);
					if (ABP) {
						ABP.AVAIL_BY_PERIOD.forEach((period) => {
							period.ALLOCATED_HRS = period.ALLOCATED_HRS ? period.ALLOCATED_HRS : 0;
							period.AVAILABLE_HRS = period.AVAILABLE_HRS ? period.AVAILABLE_HRS : 0;
							period.NON_ALLOCATED_HRS = period.NON_ALLOCATED_HRS ? period.NON_ALLOCATED_HRS : 0;

							period.START = Format.abapTimestampToDate(period.BUPER + "01");
							period.END = Format.abapTimestampToDate(period.BUPER + this.monthDays(period.BUPER));
							if (+period.ALLOCATED_HRS >= +period.AVAILABLE_HRS) {
								period.COLOR = "#e3e3e3";
							} else if (+period.NON_ALLOCATED_HRS === +row.AVAILABLE_HRS) {
								period.COLOR = "#73e368";
							} else {
								period.COLOR = "#f0e269";
							}
							period.LABEL = parseInt(period.AVAILABLE_HRS, 10) - parseInt(period.ALLOCATED_HRS, 10);

						});
					}

					const color = function (oRow) {
						const colorValue = row.nodes.find(x => x.AVAIL_BY_PERIOD.find(y => y.AVAILABLE_HRS < y.ALLOCATED_HRS) && x.ALLOCATION.find(y => y.OBJNR ===
							row.OBJNR && y.OVER_ALLOCATED)) ? {
							line: "#ff3333",
							fill: "#ff9494"
						} : {
							line: "#5ea9ff",
							fill: "#94dfff"
						};
						return colorValue;
					};

					const data = {
						ID: row.OBJNR + row.ARBPL,
						ProjId: row.IDENTIFICATION,
						Type: row.Type,
						OBJNR: row.OBJNR,
						ARBPL: row.ARBPL,
						AVAILABLE_HRS: AVAILABLE,
						isLink: true,
						ALLOCATED_HRS: ALLOCATED,
						POST1: this._oModel.oData.PROJECT_TREE_ALLOCATION.find(x => x.OBJNR === row.OBJNR).POST1,
						hideSelect: true, //!detailView,
						header: true,
						// AVAIL_BY_PERIOD: ABP ? ABP.AVAIL_BY_PERIOD : null, 
						// row.periods.filter(x => x.RequiredHrs !== 0),
						utilization: [{
							ID: row.OBJNR + row.ARBPL + "01",
							startDate: limits.min,
							finishDate: limits.max,
							periods: row.periods,
							lineColor: color(row).line,
							fillColor: color(row).fill
						}],
						labels: row.periods,
						nodes: detailView ? row.nodes : null
					};
					data.SELECT_ROW = data.nodes && data.nodes.length > 0 ? data.nodes.some(x => x.SELECT_ROW) : false;
					data.PARTIAL_ROW = data.nodes && data.nodes.length > 0 ? data.nodes.some(x => !x.SELECT_ROW) : false;

					acc.push(data);
					return acc;
				}.bind(this), [])
			};

			if (!resList.find(x => x === filterWrkCentre)) { resList.push(filterWrkCentre); } // add selected worcentre to the list.
			resList = [...new Set(resList)];
			this._oModel.setProperty("/wrkCentres", resList
				.filter(x => x)
				.sort()
				.map(x => ({ Name: x })));

			if (!filterWrkCentre) {
				this._oModel.setProperty("/SelectedName", fldNameAll);
			} else { this._oModel.setProperty("/SelectedName", filterWrkCentre); }

			const highlighList = this._oModel.oData.PROJECT_TREE_ALLOCATION.filter(x => x.REQUIRED_BY_PERIOD).reduce(function (acc, line) {

				if (filterWrkCentre && line.REQUIRED_BY_PERIOD.find(x => x.ARBPL === filterWrkCentre)) { acc.push(line.OBJNR); }
				else if (!filterWrkCentre && line.REQUIRED_BY_PERIOD.find(x => resList.find(y => y === x.ARBPL))) { acc.push(line.OBJNR); }

				return acc;
			}, []);

			sap.ui.getCore().getEventBus().publish("gantt", "highlightRows", highlighList);

			const expandShapeModel = header.nodes.reduce(function (acc, row, index) {
				acc["PATH:" + row.ID + "|SCHEME:default[" + index + "]"] = constParam.getExpandModel();
				return acc;
			}, {});
			this._fragment._oExpandModel.mExpanded = expandShapeModel;

			return header;

		},

		resource_info: function (wrkCentre, objnr) {

			const res_rows = this._oModel.oData.RES_TREE_ALLOCATION.reduce((acc, res_row) => {
				if (res_row.TYPE !== "WC") { return acc; }
				if (res_row.IDENTIFICATION !== wrkCentre) { return acc; } // && wrkCentre) return acc;
				res_row.Type = res_row.TYPE;
				if (res_row.AVAIL_BY_PERIOD && res_row.AVAIL_BY_PERIOD.length > 0) {
					res_row.SELECT_ROW = res_row.ALLOCATION && res_row.ALLOCATION.length > 0 && res_row.ALLOCATION.filter(x => x.OBJNR === objnr &&
						x.ARBPL === wrkCentre).length > 0 ? true :
						false;
					res_row.LINK_OBJNR = objnr;
					res_row.AVAIL_BY_PERIOD.forEach((row) => {
						row.ALLOCATED_HRS = row.ALLOCATED_HRS ? row.ALLOCATED_HRS : 0;
						row.AVAILABLE_HRS = row.AVAILABLE_HRS ? row.AVAILABLE_HRS : 0;
						row.NON_ALLOCATED_HRS = row.NON_ALLOCATED_HRS ? row.NON_ALLOCATED_HRS : 0;

						row.START = Format.abapTimestampToDate(row.BUPER + "01");
						row.END = Format.abapTimestampToDate(row.BUPER + this.monthDays(row.BUPER));

						if (res_row.SELECT_ROW && res_row.ALLOCATION.find(x => x.BUPER === row.BUPER && x.OBJNR === res_row.LINK_OBJNR)) {
							row.LABEL2 = parseInt(res_row.ALLOCATION.reduce((a, x) => x.BUPER === row.BUPER && x.OBJNR === res_row.LINK_OBJNR ? a + x.ALLOC : a, 0), 10);
							// .filter(x => x.BUPER === row.BUPER && x.OBJNR === res_row.LINK_OBJNR)

						} else { row.LABEL2 = undefined; }

						if (parseInt(row.ALLOCATED_HRS, 10) > parseInt(row.AVAILABLE_HRS, 10)) {
							row.COLOR = constParam.colorModel().ganttResRed;
						} else if (parseInt(row.ALLOCATED_HRS, 10) === parseInt(row.AVAILABLE_HRS, 10)) {
							row.COLOR = "#e3e3e3";
						} else if (+row.NON_ALLOCATED_HRS === +row.AVAILABLE_HRS) {
							row.COLOR = constParam.colorModel().ganttResGreen;
						} else {
							row.COLOR = "#bfe8be";
						}

						row.height = Math.round(parseInt(row.ALLOCATED_HRS, 10) / parseInt(row.AVAILABLE_HRS, 10) * 28);
						row.height = row.height === 0 ? 1 : row.height;

						if (row.height > 28) {
							row.redHeight = 4;
							row.redPosY = -14;
							row.height = 28;
						} else {
							row.redHeight = 1;
							row.redPosY = 0;
						}
						row.PosY = 16 - (Math.round(row.height / 2));

						row.LABEL = parseInt(row.AVAILABLE_HRS, 10) - parseInt(row.ALLOCATED_HRS, 10);
						row.MIDDLE = this.fnMiddle(Format.abapTimestampToDate(row.BUPER + "01"));

					});

				}
				res_row.ID = res_row.NAME;
				res_row.hideSelect = false;
				res_row.IconColor = res_row.AVAIL_BY_PERIOD.find(x => x.redPosY !== 0) ? constParam.colorModel().ganttResRed : undefined;
				acc.push(Object.assign({}, res_row));
				return acc;
			}, []);

			return res_rows;

		},

		getResourceAllocation: function (wrkCentre) {

			const getNewData = (sDataTable, callFunc) => {
				return new Promise(
					(resolve, reject) => {
						this._mainModel.callFunction("/actionCapPlan", {
							urlParameters: {
								action: "cap_dyn_table",
								parameters: sDataTable
							},
							success: (oData) => {
								const dynData = JSON.parse(oData.actionCapPlan.jsonString1);
								this._oModel.setProperty("/" + sDataTable, dynData);

								if (oData.actionCapPlan.jsonString2.length > 0) {
									const dynCol = JSON.parse(oData.actionCapPlan.jsonString2);
									this._oModel.setProperty("/PERIODS_IN_SCOPE", dynCol);
								}
								resolve(callFunc);
							}
						});
					});
			};

			Promise.all([
				getNewData("PROJECT_TREE_ALLOCATION"),
				getNewData("RES_TREE_ALLOCATION", function () {

					this._oModel.setProperty("/res_rows", this.buildChart(wrkCentre), false);

					// this._fragment.collapse("utilization", 0);
					if (this._oModel.getProperty("/res_rows").nodes.length > 1) { this.changeRowHeight(66); }
					else { this.changeRowHeight(33); }

					this._fragment.setBusy(false);
					this.expand();

				}.bind(this))

			])
				.then(function (actionList) {
					actionList.forEach(function (action) {
						if (action) { action(); }
					});
				});
		},

		fnSupply: function (available, required) {
			if (+available > +required) { return parseInt(required, 10); }
			return parseInt(available, 10);
		},

		expand: function () {

		},

		changeRowHeight: function (action = 33) { },

		test2: function (oEvent) {
			// this._fragment.getTable().setRowHeight(66);
			this._fragment.expand("utilization", [...Array(20).keys()]);
		},
		test1: function (oEvent) {
			this._fragment.getTable().setRowHeight(33);
			// this._fragment.redraw("initialRender");
			this._fragment.collapse("utilization", 0);
		},

		fnTimeConverter: function (arg) {
			return chartUtil.fnTimeConverter(arg);
		},

		capitalize: function (text) {
			return text ? text.toUpperCase(text) : text;
		},

		fnMiddle: function (arg) {
			if (!arg) { return arg; }
			const currentDate = new Date();
			const outDate = new Date(currentDate.setFullYear(arg.getFullYear(), arg.getMonth(), 15));
			return outDate;
		},

		utilPeriodTooltip: function (val1, val2) {
			return "Required: " + val1 + "\n" + "Allocated: " + val2;
		},

		resAllocations: function () {

			const oTableResGantt = this._fragment.getTable();
			const index = oTableResGantt.getSelectedIndex();
			const data = oTableResGantt.getContextByIndex(index).getObject();
			const shapeData = {
				name: oTableResGantt.getContextByIndex(index).getObject().NAME
			};

			this._oModel.setProperty("/elementDetail", {
				elTitle: data.Type === "WC" ? data.POST1 : data.ProjId + " " + data.POST1
			});

			if (!this._oAllocDialog) {
				Fragment.load({
					name: "com.noveco.pmwb.view.f.ganttAllocationDetails",
					controller: this
				}).then(function (oDialog) {

					sap.ui.getCore().byId("idAllocationTable").setFixedColumnCount(data.Type === "WC" ? 6 : 4);

					this._oAllocDialog = oDialog;
					this._oAllocDialog.setModel(this._oModel);
					this._oAllocDialog.setModel(this._uiModel, "header");

					function userCode(dynData) {
						const seRowColor = data.Type === "WC" ? {
							objnr: data.LINK_OBJNR
						} : undefined;

						//  Highligh current project
						if (seRowColor) {
							const selRow = dynData.find(x => x.OBJNR === seRowColor.objnr);
							if (selRow) { selRow.highColor = "Information"; }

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
						type: data.Type === "WC" ? "CAP_ALLOC_REPORT" : "REPORT_CAP_USED",
						parameter: data.Type === "WC" ? shapeData.name : [...[data.OBJNR], data.RES_NAME, data.Type].toString(),
						rowPath: "/reportRows",
						skipColumns: ["PLANS_NAME", "WERKS"],
						columnOrder: ["ICON", "PSPID", "IDENTIFICATION", "ARBPL", "ARBPL_NAME", "TOTAL"],
						hideEmptyFields: true,
						userTemplate: function (sName, fType) {
							return this.resAllocUserTemplate(sName, fType);
						}.bind(this),
						userCode: userCode
					}, sap.ui.getCore().byId("idAllocationTable"), this)
						.then(function (dynData) {
							this._oModel.setProperty("/dynData", dynData);
						}.bind(this));
					this._oAllocDialog.open();
				}.bind(this));
			}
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
				default:
					return fType === "I" ? new Text({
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

		closeElementDialog: function () {
			this._oAllocDialog.close();
			this._oAllocDialog.destroy();
			this._oAllocDialog = null;
		},

	});

});