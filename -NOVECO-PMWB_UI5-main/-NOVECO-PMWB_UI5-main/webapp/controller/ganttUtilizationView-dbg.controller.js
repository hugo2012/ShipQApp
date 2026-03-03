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
			sap.ui.getCore().getEventBus().subscribe("ganttTree", "total_horizon_update", this.horizonUpdate, this);

			this._parent = oArg;
			return Controller.call(this);
		},

		destroy: function () {
			sap.ui.getCore().getEventBus().unsubscribe("ganttTree", "total_horizon_update", this.horizonUpdate, this);
		},

		projectRowSelected: function (sObjnr, resName, sPath) {
			this._objnr = sObjnr;
			this._path = sPath;

			if (!this._fragment.getTable()) { return; }
			this._fragment.getTable().clearSelection();

			this._oModel.setProperty("/reportBtn", false);
			this._oModel.setProperty("/res_rows", this.buildChart(resName));

		},

		fnResNameSelectChange: function () {

			let res_name = sap.ui.core.Fragment.byId("resChart", "idResNameSelect").getSelectedKey();
			res_name = res_name === this._fragment.getModel("i18n").getResourceBundle().getText("C08") ? null : res_name;
			this._resNameSave = res_name;

			const res_rows = this.buildChart(res_name);
			this._oModel.setProperty("/res_rows", res_rows);

		},

		//		Allocation
		mapAllocations: function (selRow, selected) {

			return;
			// let selRes = this._oModel.getProperty("/selResources");

			// if (selected && selRow) {
			// 	selRes.push({
			// 		objnr: selRow.LINK_OBJNR,
			// 		res_name: selRow.RES_NAME,
			// 		pernr: selRow.IDENTIFICATION
			// 	});
			// }
			// else if (selRow) {
			// 	selRes = selRes.reduce((a, x) => x.objnr === selRow.LINK_OBJNR && x.res_name === selRow.RES_NAME && x.pernr === selRow.IDENTIFICATION ?
			// 		a : [
			// 			...a, x
			// 		], []);
			// }
			// this._oModel.setProperty("/selResources", selRes.reduce(function (acc, row) {
			// 	if (!acc.find(x => x.objnr === row.objnr && x.res_name === row.res_name && x.pernt === row.pernr)) { acc.push(row); }
			// 	return acc;
			// }, []));

			// const projReq = this._oModel.getProperty("/PROJECT_TREE_ALLOCATION").filter(x => x.REQUIRED_BY_PERIOD).reduce(function (acc, row) {

			// 	const resPeriods = [];
			// 	row.REQUIRED_BY_PERIOD.forEach(function (period) {
			// 		const exisReq = acc.find(x => x.RES_NAME === period.RES_NAME && x.OBJNR === period.OBJNR);
			// 		if (exisReq) { exisReq.REQUIRED += period.REQUIRED_HRS; }
			// 		else {
			// 			acc.push({
			// 				OBJNR: row.OBJNR,
			// 				RES_NAME: period.RES_NAME,
			// 				BUPER: period.BUPER,
			// 				REQUIRED: period.REQUIRED_HRS
			// 			});
			// 		}
			// 	});
			// 	return acc;
			// }, []);

			// const resAvail = this._oModel.getProperty("/RES_TREE_ALLOCATION").filter(x => x.TYPE === "PER" && x.AVAIL_BY_PERIOD).reduce(
			// 	function (acc, row) {

			// 		const resPeriods = [];
			// 		row.AVAIL_BY_PERIOD.forEach(function (period) {
			// 			acc.push({
			// 				PERNR: row.IDENTIFICATION,
			// 				BUPER: period.BUPER,
			// 				AVAILABLE: period.NON_ALLOCATED_HRS
			// 			});
			// 		});

			// 		return acc;
			// 	}, []);

			// projReq.forEach(function (row) {
			// 	const comRes = selRes.filter(x => x.objnr === row.OBJNR && x.res_name === row.RES_NAME);
			// 	const availHrs = comRes.reduce(function (acc, resource) {
			// 		const hrs = resAvail.find(x => x.PERNR === resource.pernr && x.BUPER === row.BUPER).AVAILABLE;
			// 		acc = hrs ? acc + hrs : acc;
			// 		return acc;
			// 	}, 0);
			// 	const allocDelta = parseInt((availHrs - row.REQUIRED) / comRes.length);
			// 	let reqDelta = parseInt(row.REQUIRED / comRes.length);
			// 	comRes.forEach(function (resource) {
			// 		const res = resAvail.find(x => x.PERNR === resource.pernr && x.BUPER === row.BUPER);
			// 		const prj = Object.assign({}, row);

			// 		if (res.AVAILABLE > reqDelta && allocDelta > 0) {
			// 			res.AVAILABLE = res.AVAILABLE - reqDelta;
			// 			prj.ALLOCATED = reqDelta;
			// 		} else if (res.AVAILABLE < reqDelta && allocDelta > 0) {
			// 			reqDelta = parseInt((row.REQUIRED - res.AVAILABLE) / (comRes.length - 1));
			// 			prj.ALLOCATED = res.AVAILABLE;
			// 			res.AVAILABLE = 0;
			// 		} else if (allocDelta < 0) {
			// 			prj.ALLOCATED = res.AVAILABLE - allocDelta;
			// 			res.AVAILABLE = allocDelta;
			// 		}
			// 		res.PROJ = !res.PROJ ? [prj] : [...res.PROJ, prj];
			// 	}, 0);
			// });

			// this._oModel.setProperty("/proj_Req", projReq);
			// this._oModel.setProperty("/resAvail", resAvail);

		},

		selectRow: function (oEvent) {

			this._fragment.setBusy(true);

			const selRow = oEvent.getSource().getBindingContext().getObject();
			const resName = sap.ui.core.Fragment.byId("resChart", "idResNameSelect").getSelectedKey();
			const allocation = {};

			this._resNameSave = resName === this._fragment.getModel("i18n").getResourceBundle().getText("C08") ? null : resName;

			const hasChildren = selRow.nodes && selRow.nodes.length > 0;

			allocation.res_name = selRow.RES_NAME;

			if (oEvent.getParameter("selected")) {
				if (hasChildren) {
					allocation.res_node_keys = selRow.nodes.reduce(function (acc, row) {
						acc.push(row.NODE_KEY);
						return acc;
					}, []);
					allocation.objnr = selRow.OBJNR;
				} else {
					allocation.res_node_keys = [selRow.NODE_KEY];
					allocation.objnr = selRow.LINK_OBJNR;
				}
			} else {
				allocation.res_node_keys = [];
				if (hasChildren) {
					selRow.nodes.forEach(function (row) {
						allocation.res_node_keys.push(this._oModel.oData.PROJECT_TREE_ALLOCATION.find(x => x.NAME === row.NAME && x.OBJNR === row.LINK_OBJNR)
							.NODE_KEY);
					}.bind(this));
					allocation.objnr = selRow.OBJNR;
				} else {
					allocation.res_node_keys.push(this._oModel.oData.PROJECT_TREE_ALLOCATION.find(x => x.NAME === selRow.NAME && x.OBJNR === selRow.LINK_OBJNR)
						.NODE_KEY);
					allocation.objnr = selRow.LINK_OBJNR;
				}
			}

			this._mainModel.callFunction(
				"/actionResPlan", {
				method: "GET",
				urlParameters: {
					action: oEvent.getParameter("selected") ? "allocResAlv" : "deallocResProj",
					parameters: JSON.stringify(allocation),
				},
				success: function (oData, response) {
					sap.ui.getCore().getEventBus().publish("gantt", "refreshTree", {
						res_name: selRow.RES_NAME
					});
					this.getResourceAllocation();
					this._fragment.setBusy(false);
				}.bind(this),
				error: function (oError) { }
			});
		},

		// rowSelectionChange: function (oEvent) {
		// 	if (!oEvent.getParameter("userInteraction")) {
		// 		return;
		// 	}
		// 	this.setAllocationByIndex(oEvent.getParameter("rowContext").getObject());
		// },

		horizonUpdate: function (a, b, horizon) {
			this._fragment.getAxisTimeStrategy().setTotalHorizon(horizon);
		},

		getData: function (context) {

			//		debugger;
			this._oModel = this._parent._oModel;
			this._treeModel = this._parent._treeModel;
			this._uiModel = this._parent._uiModel;
			this._mainModel = this._parent.mainModel();
			this._fragment = this._parent._resFragment;

			this._objnr = context.getObject().Objnr;
			this._path = context.getPath();
			this._resNameSave = null;

			this._oModel.setProperty("/selResources", []);

			chartUtil.syncHorizon(this._fragment);
			chartUtil.setTableBinding("/res_rows", this._fragment.getTable(), 1);

			const extraColumn = [];
			extraColumn.push({
				maxLength: "2rem",
				name: "SELECT_ROW",
				"sap:gantt_order": "2",
				"sap:gantt_visible": "true",
				"sap:label": "-",
				type: "Edm.String"
			});

			chartUtil.setTableColumns({
				variant: "RESPLAN_RES",
				extraColumns: extraColumn,
				columnOrder: ["POST1", "SELECT_ROW", "RES_NAME", "EXCEPTION", "AVAILABLE_HRS", "ALLOCATED_HRS", "NOT_ALLOCATED_HRS",
					"IDENTIFICATION"
				],
				sMetaTable: "NOVECO.UI5_PMWB_SRV.ResourceNode",
				labelReplace: {
					POST1: this._mainModel.getMetaModel().getODataEntityType("NOVECO.UI5_PMWB_SRV.ProjectNode").property.find(x => x.name ===
						"ProjId")["sap:label"]
				},
				sColumnDataPath: "resourceColumns",
				oTable: this._fragment.getTable(),
				that: this._parent,
				bSaveLayout: false,
				dataModel: this._mainModel,
				isUtilization: true
			});

			this._fragment.getTable().expandToLevel(1);

			this.pressButton();
			Util.setGlobalVar("GV_GANTT_RES_SIM", "X");
		},

		_resLoaded: function (value) {
			if (!value) { return this._treeModel.getProperty("/resLoaded"); }
			this._treeModel.setProperty("/resLoaded", value);
			return null;
		},

		pressButton: function (isRefresh) {

			this._fragment.setBusy(true);

			if (isRefresh) {
				if (!this._resLoaded()) { this._resLoaded(true); }
				this.getResourceAllocation(this._resNameSave);
			} else {
				this._mainModel.callFunction(
					"/actionResPlan", {
					urlParameters: {
						action: "epm_to_res_sync", //this._resLoaded() ? "epm_to_res_sync" : "open_res",
						parameters: " "
					},
					success: function (oData) {
						if (!this._resLoaded()) { this._resLoaded(true); }
						this.getResourceAllocation(this._resNameSave);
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

		buildChart: function (res_name) {
			const treeData = this._oModel.getProperty("/PROJECT_TREE_ALLOCATION");

			if (!this._objnr) {
				this._objnr = treeData.find(x => x.TYPE === "PD").OBJNR;
				this._path = "/rows/nodes/0";
			}

			const children = Util.getChildren(this._oModel.getProperty("/rows"), this._path).reduce(function (acc, row) {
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
			}.bind(this), []);

			return this.MultiRowInfo(children, res_name);

		},

		MultiRowInfo: function (summary_lines, filterResNameParam) {
			const filterResName = this._resNameSave ? this._resNameSave : filterResNameParam;

			let out = [];
			const txtAll = this._fragment.getModel("i18n").getResourceBundle().getText("C08");
			let resList = [txtAll];

			const periods = this._oModel.oData.PERIODS_IN_SCOPE.map(function (row) {
				return {
					BUPER: row.BUPER.toString()
				};
			});

			const limits = {
				min: Format.abapTimestampToDate(periods[0].BUPER + "01"),
				max: Format.abapTimestampToDate(periods[periods.length - 1].BUPER + "" + this.monthDays(periods[periods.length -
					1]
					.BUPER + ""))
			};

			summary_lines.forEach(function (sumLine) {

				let resNames = sumLine.REQUIRED_BY_PERIOD.reduce(function (acc, row) {
					if (!acc.find(x => x === row.RES_NAME)) { acc.push(row.RES_NAME); }
					return acc;
				}, []);

				resNames = [...new Set(resNames)];
				resList = resList.concat(resNames);

				if (filterResName && resNames.filter(x => x === filterResName.length >= 1)) {
					resNames = resNames.filter(x => x === filterResName);
				}

				const availableHrs = function (BUPER, res_name) {
					if (!sumLine.ALLOCATION) { return 0; }
					const filteredData = sumLine.ALLOCATION.reduce((acc, row) => row.BUPER === BUPER && row.RES_NAME === res_name ? acc + row.ALLOC : acc, 0);
					return filteredData;
				};

				out = resNames.reduce(function (acPer, res_name) {
					const outPeriods = sumLine ? periods.reduce(function (acc, row) {
						const required = sumLine.REQUIRED_BY_PERIOD.find(x => x.BUPER + "" === row.BUPER + "" && x.RES_NAME === res_name);

						const aStr = sumLine.strBuper && sumLine.strBuper === row.BUPER ? row.BUPER + sumLine.strDate : false;
						const aFin = sumLine.finBuper && sumLine.finBuper === row.BUPER ? row.BUPER + sumLine.finDate : false;
						const perLine = {
							Buper: row.BUPER,
							AvailableHrs: availableHrs.call(this, row.BUPER, res_name),
							start: Format.abapTimestampToDate(aStr ? aStr : row.BUPER + "01"),
							end: Format.abapTimestampToDate(aFin ? aFin : row.BUPER + this.monthDays(row.BUPER)),
							MEINH: sumLine.MEINH
						};
						const fillLine = function (buper, start, end) {
							return {
								Buper: buper,
								RequiredHrs: 0,
								AvailableHrs: 0,
								start: start,
								end: end,
								MEINH: sumLine.MEINH
							};
						};

						if (required) {
							perLine.RequiredHrs = required.REQUIRED_HRS;
							perLine.middle = this.fnMiddle(Format.abapTimestampToDate(row.BUPER + "01"));
							perLine.MEINH = sumLine.MEINH;
						} else { perLine.RequiredHrs = 0; }
						perLine.label = Math.round(perLine.AvailableHrs) + "/" + Math.round(perLine.RequiredHrs) + " " + sumLine.MEINH;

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
					}.bind(this), []) : [];

					acPer.push({
						OBJNR: sumLine.OBJNR,
						IDENTIFICATION: sumLine.IDENTIFICATION,
						Type: sumLine.TYPE,
						RES_NAME: res_name,
						periods: outPeriods,
						nodes: this.resource_info(res_name, sumLine.OBJNR)
					});
					return acPer;
				}.bind(this), out);

			}.bind(this));

			const detailView = out.length > 1 ? false : true;

			const header = {
				nodes: out.reduce(function (acc, row) {
					const ALLOCATED = row.periods.reduce((a, r) => r.AvailableHrs ? a + +r.AvailableHrs : a, 0);
					const AVAILABLE = row.nodes.reduce((a, r) => a + r.AVAILABLE_HRS, 0);

					const color = () => {
						return row.nodes.find(x => x.AVAIL_BY_PERIOD && x.AVAIL_BY_PERIOD.find(y => y.AVAILABLE_HRS < y.ALLOCATED_HRS) && x.ALLOCATION.find(y => y.OBJNR ===
							row.OBJNR && y.OVER_ALLOCATED)) ? {
							line: "#ff3333",
							fill: "#ff9494"
						} : {
							line: "#5ea9ff",
							fill: "#94dfff"
						};
					};

					const data = {
						ID: row.OBJNR + row.RES_NAME,
						ProjId: row.IDENTIFICATION,
						Type: row.Type,
						OBJNR: row.OBJNR,
						RES_NAME: row.RES_NAME,
						AVAILABLE_HRS: AVAILABLE,
						ALLOCATED_HRS: ALLOCATED,
						isLink: true,
						POST1: this._oModel.oData.PROJECT_TREE_ALLOCATION.find(x => x.OBJNR === row.OBJNR).POST1,
						hideSelect: !detailView,
						header: true,
						AVAIL_BY_PERIOD: row.periods.filter(x => x.RequiredHrs !== 0),
						utilization: [{
							ID: row.OBJNR + row.RES_NAME + "01",
							startDate: limits.min,
							finishDate: limits.max,
							periods: row.periods,
							lineColor: color(row).line,
							fillColor: color(row).fill
						}],
						labels: row.periods,
						nodes: detailView ? row.nodes : null,
						NAME: row.nodes.reduce((ac, rw) => [...ac, rw.NAME], []).toString()
					};
					data.SELECT_ROW = data.nodes && data.nodes.length > 0 ? data.nodes.some(x => x.SELECT_ROW) : false;
					data.PARTIAL_ROW = data.nodes && data.nodes.length > 0 ? data.nodes.some(x => !x.SELECT_ROW) : false;

					acc.push(data);
					return acc;
				}.bind(this), [])
			};

			if (!resList.find(x => x === filterResName)) { resList.push(filterResName); } // add selected worcentre to the list.
			resList = [...new Set(resList)];
			this._oModel.setProperty("/resNames", resList
				.filter(x => x)
				.sort()
				.map(x => ({
					Name: x
				})));

			if (!filterResName) {
				this._oModel.setProperty("/SelectedName", txtAll);
			} else { this._oModel.setProperty("/SelectedName", filterResName); }

			const highlighList = this._oModel.oData.PROJECT_TREE_ALLOCATION.filter(x => x.REQUIRED_BY_PERIOD).reduce(function (acc, line) {

				if (filterResName && line.REQUIRED_BY_PERIOD.find(x => x.RES_NAME === filterResName)) { acc.push(line.OBJNR); }
				else if (!filterResName && line.REQUIRED_BY_PERIOD.find(x => resList.find(y => y === x.RES_NAME))) { acc.push(line.OBJNR); }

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

		resource_info: function (res_name, objnr) {

			const res_rows = this._oModel.oData.RES_TREE_ALLOCATION.reduce(function (acc, res_row) {
				if (res_row.TYPE !== "PER") { return acc; }
				if (res_row.RES_NAME !== res_name) { return acc; }
				res_row.Type = res_row.TYPE;
				if (res_row.AVAIL_BY_PERIOD && res_row.AVAIL_BY_PERIOD.length > 0) {

					res_row.SELECT_ROW = res_row.ALLOCATION && res_row.ALLOCATION.length > 0 && res_row.ALLOCATION.filter(x => x.OBJNR === objnr).length >
						0 ? true :
						false;

					res_row.LINK_OBJNR = objnr;
					res_row.AVAIL_BY_PERIOD.forEach(function (row) {
						row.ALLOCATED_HRS = row.ALLOCATED_HRS ? row.ALLOCATED_HRS : 0;
						row.AVAILABLE_HRS = row.AVAILABLE_HRS ? row.AVAILABLE_HRS : 0;
						row.NON_ALLOCATED_HRS = row.NON_ALLOCATED_HRS ? row.NON_ALLOCATED_HRS : 0;

						row.START = Format.abapTimestampToDate(row.BUPER + "01");
						row.END = Format.abapTimestampToDate(row.BUPER + this.monthDays(row.BUPER));


						// eslint-disable-next-line no-nested-ternary
						row.COLOR = Math.round(row.ALLOCATED_HRS) > Math.round(row.AVAILABLE_HRS) ? constParam.colorModel().ganttResRed :
							// eslint-disable-next-line no-nested-ternary
							Math.round(row.ALLOCATED_HRS) === Math.round(row.AVAILABLE_HRS) ? "#e3e3e3" :
								+row.NON_ALLOCATED_HRS === +row.AVAILABLE_HRS ? constParam.colorModel().ganttResGreen :
									"#bfe8be";

						if (res_row.SELECT_ROW && res_row.ALLOCATION.find(x => x.BUPER === row.BUPER && x.OBJNR === res_row.LINK_OBJNR)) {
							row.LABEL2 = Math.round(res_row.ALLOCATION.filter(x => x.BUPER === row.BUPER && x.OBJNR === res_row.LINK_OBJNR)
								.reduce((a, x) => a + x.ALLOC, 0));
						} else { row.LABEL2 = undefined; }

						row.LABEL = Math.round(row.AVAILABLE_HRS) - Math.round(row.ALLOCATED_HRS);

						const AllocHrs = row.ALLOCATED_HRS;

						row.height = Math.round(Math.round(AllocHrs) / Math.round(row.AVAILABLE_HRS) * 28);
						row.height = row.height === 0 ? 1 : row.height;

						if (row.height > 28) {
							row.redHeight = 4;
							row.redPosY = -14;
							row.height = 28;
						} else {
							row.redHeight = 1;
							row.redPosY = 0;
						}

						row.PosY = 16 - (Math.round(row.height / 2)); //    parseFloat(row.height/2).toFixed(0);  

						row.MIDDLE = this.fnMiddle(Format.abapTimestampToDate(row.BUPER + "01"));

					}.bind(this));
				}
				res_row.ID = res_row.NAME;
				res_row.IconColor = res_row.AVAIL_BY_PERIOD && res_row.AVAIL_BY_PERIOD.find(x => x.redPosY !== 0) ? constParam.colorModel().ganttResRed : undefined;
				acc.push(Object.assign({}, res_row));
				return acc;
			}.bind(this), []);

			return res_rows;

		},

		getResourceAllocation: function (resName) {

			const getNewData = function (sDataTable, callFunc) {
				return new Promise(
					function (resolve, reject) {
						this._mainModel.callFunction("/actionResPlan", {
							urlParameters: {
								action: "res_dyn_table",
								parameters: sDataTable
							},
							success: function (oData) {

								const dynData = JSON.parse(oData.actionResPlan.jsonString1);
								this._oModel.setProperty("/" + sDataTable, dynData);

								if (oData.actionResPlan.jsonString2.length > 0) {
									const dynCol = JSON.parse(oData.actionResPlan.jsonString2);
									this._oModel.setProperty("/PERIODS_IN_SCOPE", dynCol);
								}

								resolve(callFunc);
							}.bind(this)
						});
					}.bind(this));
			}.bind(this);

			// const fetchData = function (sEntitySet, sDataTable, callFunc) {
			// 	return new Promise(
			// 		function (resolve, reject) {
			// 			this._mainModel.read(sEntitySet, {
			// 				success: function (oData) {
			// 					this._oModel.setProperty("/" + sDataTable, oData.results);
			// 					resolve(callFunc);
			// 				}.bind(this)
			// 			});
			// 		}.bind(this));
			// }.bind(this);

			Promise.all([
				getNewData("PROJECT_TREE_ALLOCATION"),
				getNewData("RES_TREE_ALLOCATION", function () {
					this._oModel.setProperty("/res_rows", this.buildChart(resName));
					this._fragment.setBusy(false);
					Util.getProjHdr(this._mainModel, this._uiModel);
				}.bind(this))

			])
				.then(function (actionList) {
					actionList.forEach(function (action) {
						if (action) { action(); }
					});
				});
		},

		fnSupply: function (available, required) {
			return +available > +required ? Math.round(required) : Math.round(available);
		},

		expand: function () {
			this._fragment.expand("utilization", [...Array(30).keys()]);
		},

		resAllocations: function (oEvent) {

			const oTableResGantt = this._fragment.getTable();
			const index = oTableResGantt.getSelectedIndex();
			const data = oTableResGantt.getContextByIndex(index).getObject();
			const shapeData = {
				name: data.NAME
			};

			this._oModel.setProperty("/elementDetail", {
				elTitle: data.Type === "PER" ? [data.POST1, " (", data.RES_NAME, ")"].join(" ") : data.ProjId + " " + data.POST1
			});

			if (!this._oAllocDialog) {
				Fragment.load({
					name: "com.noveco.pmwb.view.f.ganttAllocationDetails",
					controller: this
				}).then(function (oDialog) {

					this._oAllocDialog = oDialog;
					this._oAllocDialog.setModel(this._oModel);
					this._oAllocDialog.setModel(this._uiModel, "header");

					sap.ui.getCore().byId("idAllocationTable").setFixedColumnCount(data.Type === "PER" ? 6 : 5);

					function userCode(dynData) {
						const seRowColor = data.Type === "PER" ? {
							objnr: data.LINK_OBJNR
						} : undefined;

						//  Highligh current project
						if (seRowColor) {
							const selRow = dynData.find(x => x.OBJNR === seRowColor.objnr);
							if (selRow) { selRow.highColor = "Information"; }

							dynData.forEach(function (row) {
								row.bkgColor = row.EXCEPTION.length === 0 ? undefined : constParam.colorModel().ganttOverAllocated;
								row.bkgColorOverAllocated = data.AVAIL_BY_PERIOD.reduce(function (acc, alloc) {
									if (alloc.LABEL < 0 && row[alloc.BUPER]) { acc.push(alloc.BUPER); }
									return acc;
								}, []);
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
						type: data.Type === "PER" ? "RES_ALLOC_REPORT" : "REPORT_RES_USED",
						parameter: data.Type === "PER" ? shapeData.name : [...[data.OBJNR], data.RES_NAME, data.Type].toString(),
						rowPath: "/reportRows",
						skipColumns: ["ARBPL", "ARBPL_NAME", "PLANS_NAME", "WERKS"],
						columnOrder: ["ICON", "PSPID", "IDENTIFICATION", "PERSON_NAME", "RES_NAME", "TOTAL"],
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

		closeElementDialog: function () {
			this._oAllocDialog.close();
			this._oAllocDialog.destroy();
			this._oAllocDialog = null;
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
								path: "bkgColorOverAllocated"
							}],
							formatter: function (sValue, bkgColor) {
								if (sName === "TOTAL") { return ""; }
								if (sValue && sValue !== 0 && bkgColor.find(x => x === sName)) { return constParam.colorModel().ganttOverAllocated; }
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

		rowSelectionChange: function (oEvent) {

			const oTableResGantt = this._fragment.getTable();
			const index = oTableResGantt.getSelectedIndex();
			if (index === -1) {
				this._oModel.setProperty("/reportBtn", false);
				return;
			}
			this._oModel.setProperty("/reportBtn", true);
		},

		fnTimeConverter: function (arg) {
			return chartUtil.fnTimeConverter(arg);
		},

		capitalize: function (text) {
			return text ? text.toUpperCase() : text;
		},

		fnMiddle: function (arg) {
			if (!arg) { return arg; }
			let outDate = new Date();
			outDate = new Date(outDate.setFullYear(arg.getFullYear(), arg.getMonth(), 15));
			return outDate;
		},

		utilPeriodTooltip: function (val1, val2, uom) {
			return "Required: " + parseFloat(val1).toFixed(0) + " " + uom + "\n" + "Allocated: " + parseFloat(val2).toFixed(0) + " " + uom;
		}

	});

});