sap.ui.define([
	"sap/ui/core/mvc/Controller",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/utils/serverMessages"

], function (Controller, Util, srvMessages) {
	"use strict";

	var that, c_this;
	var ganttMode;

	return Controller.extend("com.noveco.pmwb.controller.ganntChart", {

		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.noveco.pmwb.view.ganntChart
		 */
		onInit: function () {

		},

		constructor: function () {
			c_this = this;
			this.ganttUndo = [];

			return Controller.call(this);
		},

		initGanttCtrl: function (o) {
			that = o;
		},

		initGanttChart: function (sGanttId) {


			var oTimeStrategy = that.byId(sGanttId);

			// if (!this._ZOOM_STRATEGY) {
			var oSelectedTimes = ["1month", "6month"];
			this._ZOOM_STRATEGY = oSelectedTimes.reduce(function (acc, row) {
				acc[row] = oTimeStrategy.getAxisTimeStrategy().getTimeLineOptions()[row];
				return acc;
			}.bind(this), {});

			oTimeStrategy.setAxisTimeStrategy(this._createTimeAxis());
			// }

			oTimeStrategy.getAxisTimeStrategy().setFinestTimeLineOption(this._ZOOM_STRATEGY["1month"]);
			oTimeStrategy.getAxisTimeStrategy().setCoarsestTimeLineOption(this._ZOOM_STRATEGY["6month"]);

		},

		setGanttChart: function () {
			// var oModel = this.getOwnerComponent().getModel('mainModel');
		},

		getResourceAllocation: function (sourceDuration) {

			const oStartFinish = c_this.getDuration(sourceDuration);

			var getAllocations = function (sEntitySet, sDataTable, callFunc) {
				var oModel = that.getOwnerComponent().getModel("mainModel");
				return new Promise(
					function (resolve, reject) {
						oModel.read(sEntitySet, {
							success: function (oData) {
								// that._treeModel.oData[sDataTable] = oData.results;
								that._treeModel.setProperty("/" + sDataTable, oData.results);
								resolve(callFunc);
							}.bind(that)
						});
					}.bind(that));
			}.bind(that);

			Promise.all([
				getAllocations("/ResourceNodeSet", "res_rows_data"),
				getAllocations("/ResourceAllocationSet", "res_alloc"),
				getAllocations("/ProjectGanttNodeSet", "gantt_rows_data"),
				getAllocations("/ProjectGanttAllocationsSet", "gantt_alloc", function () {


					var buildGantt = function (oDataTree, oDataAllocations, sKey, oStartEnd) {
						return oDataTree.reduce(function (acc, row) {
							// if (+row.REQUIRED_HRS === 0) //remove non planing elements
							// 	return acc;
							if ((row.Type === "WC" && sKey !== "Objid") || row.Type === "PER" && sKey !== "Objid")
								return acc;
							row["mainBody"] = [];

							oDataAllocations.filter(function (r) {
								if (sKey === "Objid")
									return row.Name === r.Werks + r.Objid + r.Plans + r.Pernr;
								else
									return r[sKey] === row[sKey];
							})
								.forEach(function (alloc_row) {
									var monthDays = function (buper) {
										var year = buper.slice(0, 4);
										var month = buper.slice(4);
										return new Date(year, month, 0).getDate();
									};
									var Capasity = sKey === "Objid" ? "AvailableHrs" : "RequiredHrs";

									alloc_row["StartDate"] = sap.gantt.misc.Format.abapTimestampToDate(alloc_row.Buper + "01");
									alloc_row["FinishDate"] = sap.gantt.misc.Format.abapTimestampToDate(alloc_row.Buper + monthDays(alloc_row.Buper));
									alloc_row[Capasity] = parseFloat(alloc_row[Capasity]).toFixed(0);
									alloc_row.AllocatedHrs = parseFloat(alloc_row.AllocatedHrs).toFixed(0);
									alloc_row.NonAllocatedHrs = parseFloat(alloc_row.NonAllocatedHrs).toFixed(0);

									alloc_row["Value"] = 100 - (alloc_row.NonAllocatedHrs / alloc_row[Capasity] * 100);
									alloc_row["PercentValue"] = parseFloat(100 - alloc_row.Value).toFixed(0) + " %";
									alloc_row["PercentValueReverse"] = parseFloat(alloc_row.Value).toFixed(0) + " %";

									var newProgressFinish = new Date((alloc_row.FinishDate.getTime() - alloc_row.StartDate.getTime()) * alloc_row.Value / 100 + alloc_row.StartDate
										.getTime());

									alloc_row["Middle"] = new Date(alloc_row.StartDate.getTime() + (alloc_row.FinishDate.getTime() - alloc_row.StartDate.getTime()) / 2);
									alloc_row["AllocationFinish"] = newProgressFinish;

									row["mainBody"].push(alloc_row);
									row["PlanAllowed"] = true;


								});

							if (oStartEnd) {
								row["projBody"] = [];
								var frow = oStartEnd.find(r => r[sKey] === row[sKey]);

								var pBody = {}; // Object.assign({}, frow.mainBody[0]);

								row.Plfaz = pBody["Plfaz"] = pBody["StartDate"] = pBody["progressFinish"] = pBody["planMarkerDate"] = pBody[
									"allocatedPos"] = frow.StartDate;
								row.Plsez = pBody["Plsez"] = pBody["FinishDate"] = frow.FinishDate;
								pBody["Objnr"] = frow.Objnr;
								pBody["Type"] = frow.Type;

								// row['Relations']
								pBody["allocatedPos"] = +row.REQUIRED_HRS !== 0 ? new Date((+row.ALLOCATED_HRS / +row.REQUIRED_HRS) * (row.Plsez.getTime() -
									row.Plfaz.getTime()) +
									row.Plfaz.getTime()) : frow.StartDate;

								if (row.mainBody.length > 0) {
									pBody["Average"] = parseFloat(row.mainBody.reduce((a, b) => a + b.Value, 0) / row.mainBody.length).toFixed(
										0);
									pBody["AverageFinishTime"] = new Date((frow.FinishDate.getTime() - frow.StartDate
										.getTime()) * pBody["Average"] / 100 + frow.StartDate.getTime());
									pBody["requirements"] = 1;
								} else {
									pBody["Average"] = "";
									pBody["requirements"] = 0;
									pBody["AverageFinishTime"] = frow.StartDate;
								}
								row["projBody"].push(pBody);

							}
							acc.push(row);
							return acc;
						}.bind(that), []);
					};

					var res_rows, gantt_rows;

					res_rows = buildGantt(that._treeModel.oData.res_rows_data, that._treeModel.oData.res_alloc, "Objid");
					gantt_rows = buildGantt(that._treeModel.oData.gantt_rows_data, that._treeModel.oData.gantt_alloc, "Objnr",
						oStartFinish);



					// that._treeModel.oData.res_rows = Util.buildTree(res_rows, 'Id', 'Parent', '000000');
					// that._treeModel.oData.gantt_rows = Util.buildTree(gantt_rows, 'Id', 'Parent', '000000');

					that._treeModel.setProperty("/res_rows", Util.buildTree(res_rows, "Id", "Parent", "000000"));
					that._treeModel.setProperty("/gantt_rows", Util.buildTree(gantt_rows, "Id", "Parent", "000000"));


					var oHorizon = oStartFinish.reduce(function (acc, row) {
						if ((row.StartDate && row.StartDate < acc.start) || !acc.start)
							acc.start = row.StartDate;

						if ((row.FinishDate && row.FinishDate > acc.finish) || !acc.finish)
							acc.finish = row.FinishDate;
						return acc;
					}, {
						start: null,
						finish: null
					});
					// c_this.setAxitTimeHorizon('GanttProjectSim', oHorizon.start, oHorizon.finish);
					// c_this.setAxitTimeHorizon('GanttResources', oHorizon.start, oHorizon.finish);

					srvMessages.hide();
					// that._treeModel.refresh(false);
				}.bind(that))
			])
				.then(function (actionList) {
					actionList.forEach(function (action) {
						if (action)
							action();
					}.bind(that));
				}.bind(that));
		},

		setAxitTimeHorizon: function (sGanttTbl, oStart, oFinish) {
			var oHStart = new Date(oStart.getTime() - 2592000000);
			that.byId(sGanttTbl).getAxisTimeStrategy().getVisibleHorizon().setStartTime(sap.gantt.misc.Format.dateToAbapTimestamp(new Date(
				oStart.getTime() - 2592000000)));
			that.byId(sGanttTbl).getAxisTimeStrategy().getTotalHorizon().setStartTime(sap.gantt.misc.Format.dateToAbapTimestamp(new Date(oStart
				.getTime() - 2592000000)));
		},

		onGanttOpen: function () {

			var mode = that._treeModel.getProperty("/ui/ganttType"),
				resType = that._treeModel.getProperty("/ui/ganttResType");

			if (!mode) {
				that._treeModel.setProperty("/ui/ganttType", "project");
				mode = that._treeModel.getProperty("/ui/ganttType");
			}
			if (!mode) {
				that._treeModel.setProperty("/ui/ganttResType", "resource");
				mode = that._treeModel.getProperty("/ui/ganttResType");
			}

			var oGanttChartContainer = that.byId("ganttContainer");
			oGanttChartContainer.removeAllGanttCharts();

			if (mode === "simulation") {
				this.setGanttSimulation();
				that.byId("GanttResourcesTable").setSelectedIndex(0);
				that.byId("GanttProjectSimTable").setSelectedIndex(0);
			} else if (mode === "project") {
				this.setGanttProject();
				that.byId("GanttProjectTable").setSelectedIndex(0);
			}
		},

		onResourceTypeChange: function () {
			const oButton = this.byId("idResourceType");
			const type = c_this.isCapPlan();

			if (type.value) {
				oButton.setIcon(type.icon1);
				that._treeModel.setProperty("/ui/ganttResType", "resource");
			} else {
				oButton.setIcon(type.icon2);
				that._treeModel.setProperty("/ui/ganttResType", "capacity");
			}

			c_this.onReloadSimulation();
		},

		isCapPlan: function () {

			const wcType = "sap-icon://company-view";
			const perType = "sap-icon://employee";
			const oButton = that.byId("idResourceType");
			var mode = that._treeModel.getProperty("/ui/ganttType"),
				resType = that._treeModel.getProperty("/ui/ganttResType");

			const retValue = {
				icon1: wcType,
				icon2: perType,
				value: true,
				abapValue: "X"
			};

			if (resType === "capacity") {
				retValue.value = true;
				retValue.abapValue = "X";
				return retValue;
			} else {
				retValue.value = false;
				retValue.abapValue = " ";
				return retValue;
			}
		},

		onGanttBarChartView: function (oEvent) {
			if (!that.byId("idGanttPeriodView"))
				return;
			if (oEvent.getParameter("pressed"))
				that.byId("idGanttPeriodViewSplitter").setSize("30%");
			else
				that.byId("idGanttPeriodViewSplitter").setSize("0%");
		},

		onChangeMode: function (event) {
			const iconResources = "sap-icon://company-view";
			const iconPlanning = "sap-icon://business-objects-experience";

			var mode = that._treeModel.getProperty("/ui/ganttType");
			// resType = that._treeModel.getProperty('/ui/ganttResType');

			if (mode === "project") {
				that.byId("idChangeMode").setIcon(iconPlanning);
				that._treeModel.oData.ui.ganttType = "simulation";
				c_this.setGanttSimulation();
			} else if (mode === "simulation") {
				that.byId("idChangeMode").setIcon(iconResources);
				that._treeModel.oData.ui.ganttType = "project";
				c_this.setGanttProject();
			}
		},

		onGanttBarChartResources: function (event) {
			if (event.getParameter("pressed")) {
				c_this.setGanntUtilization();
			} else {
				c_this.setGanttProject();
			}
		},

		setGanttInstance: function (sId) {

			const oView = that.getView();
			let oGantt = oView.byId(sId);
			const oGanttChartContainer = that.byId("ganttContainer");
			const treeTable = oGantt.getAggregation("table");

			if (!oGantt) {
				oGantt = sap.ui.xmlfragment(oView.getId(), "com.noveco.pmwb.view.f." + sId, that);
				oGantt.setModel(that._treeModel);
				switch (sId) {
					case "GanttProject":
						that.setupTable(treeTable, "/rows");
						c_this.initGanttChart("GanttProject");
						that.setTableColumns(Util.getTableColumns("PRJT"), "GanttProjectTable", "NOVECO.UI5_PMWB_SRV.ProjectNode", "ganttColumns",
							treeTable);
						break;
					case "GanttResources":
						that.setupTable(treeTable, "/res_rows");
						c_this.initGanttChart("GanttResources");
						that.byId("utilChart").setOverConsumptionMargin(3);
						that.setTableColumns(Util.getTableColumns("RES_GANTT"), "GanttResourcesTable", "NOVECO.UI5_PMWB_SRV.ResourceNode",
							"ganttResColumns", treeTable);
						break;
					case "GanttProjectSim":
						that.setupTable(treeTable, "/gantt_rows");
						c_this.initGanttChart("GanttProjectSim");
						that.setTableColumns(Util.getTableColumns("PRO_GANTT"), "GanttProjectSimTable", "NOVECO.UI5_PMWB_SRV.ProjectGanttNode",
							"ganttUtilColumns", treeTable);
						break;
					case "GanttProjectUtilization":
						that.setupTable(treeTable, "/gantt_rows");
						c_this.initGanttChart("GanttProjectUtilization");
						that.setTableColumns(Util.getTableColumns("PRO_GANTT"), "GanttProjectUtilizationTable", "NOVECO.UI5_PMWB_SRV.ProjectGanttNode",
							"ganttUtilColumns", treeTable);
				}
			}

			oGanttChartContainer.addGanttChart(oGantt);
			treeTable.expandToLevel(2);
		},

		setGanttProject: function () {
			that.byId("idGanttPeriodViewSplitter").setSize("30%");
			const oGanttChartContainer = that.byId("ganttContainer");
			oGanttChartContainer.removeAllGanttCharts();
			this.setGanttInstance("GanttProject");
		},

		setGanntUtilization: function () {
			that.byId("idGanttPeriodViewSplitter").setSize("0%");
			var oGanttChartContainer = that.byId("ganttContainer");
			oGanttChartContainer.removeAllGanttCharts();
			this.setGanttInstance("GanttProjectUtilization");
			this.setGanttInstance("GanttResources");

			this.onReloadSimulation();
		},

		setGanttSimulation: function () {
			that.byId("idGanttPeriodViewSplitter").setSize("0%");
			var oGanttChartContainer = that.byId("ganttContainer");
			// oGanttChartContainer.getModel().setProperty("/ganttGraph", false);
			oGanttChartContainer.removeAllGanttCharts();
			this.setGanttInstance("GanttProjectSim");
			this.setGanttInstance("GanttResources");

			this.onReloadSimulation();
		},

		setElementNewDate: function (sPath, oNewStart, oNewFinish, oTableGantt) {

			// var oTableGantt = this.getView().byId("GanttProject");
			var oDataModel = oTableGantt.getModel();
			// oTableGantt.invalidate();

			var newProgressFinish = new Date((oNewFinish - oNewStart) * oDataModel.getProperty(sPath + "/progressFinishPercent") + oNewStart.getTime());
			var newPlanMarkerDate = new Date((oNewFinish - oNewStart) * oDataModel.getProperty(sPath + "/planMarkerDatePercent") + oNewStart.getTime());
			var newAverageFinishTime = new Date((oNewFinish - oNewStart) * oDataModel.getProperty(sPath + "/Average") / 100 + oNewStart.getTime());

			oDataModel.setProperty(sPath + "/StartDate", oNewStart, true);
			oDataModel.setProperty(sPath + "/FinishDate", oNewFinish, true);

			oDataModel.setProperty(sPath.slice(0, sPath.length - 10) + "Plfaz", oNewStart, true);
			oDataModel.setProperty(sPath.slice(0, sPath.length - 10) + "Plsez", oNewFinish, true);

			oDataModel.setProperty(sPath + "/progressFinish", newProgressFinish, true);
			oDataModel.setProperty(sPath + "/progressFinish_top", newProgressFinish, true);
			oDataModel.setProperty(sPath + "/planMarkerDate", newPlanMarkerDate, true);
			oDataModel.setProperty(sPath + "/AverageFinishTime", newAverageFinishTime, true);

		},

		onGanttExpandAll: function (oEvent) {
			var oTable = that.byId(oEvent.getSource().data("FieldName"));
			var selIndex = oTable.getSelectedIndex();
			if (selIndex !== -1)
				Util.expandFromNode(oTable.getSelectedIndex(), oTable);
			// this.byId("GanttProjectTable").expandToLevel(10);
		},

		onGanttCollapseAll: function (oEvent) {
			var oTable = that.byId(oEvent.getSource().data("FieldName"));
			var selIndex = oTable.getSelectedIndex();
			if (selIndex !== -1)
				oTable.collapse(selIndex);
			// this.byId("GanttProjectTable").collapse(1);
			// this.byId("GanttProjectTable").expandToLevel(2);
		},

		fnAllocatedText: function (sText) {
			return sText.length > 0 ? sText + "%" : sText;
		},

		fnMove: function (oEvent) {

			var oGanttTable = this.getView().byId("GanttProject"); //oEvent.getSource();

			var selUid = oGanttTable.getSelectedShapeUid();

			if (!selUid)
				return;

			// var oneWeek = 604800000,
			// 	oneMonth = 2592000000;
			var shapeDates = oGanttTable.getSelection().mSelected.uid;
			// this.getView().byId("gantt").getSelection().getSelectedShapeDataByUid(selUid);

			var startTime = oGanttTable.getSelection().getSelectedShapeDataByUid(selUid).time;
			var endTime = oGanttTable.getSelection().getSelectedShapeDataByUid(selUid).endTime;
			var timeDiff = this.byId("zoomLabel").getText() === "Month" ? 2592000000 : 604800000;
			var oNewDateTime;

			if (oEvent.getParameter("id").indexOf("Dec") >= 0) {
				oNewDateTime = new Date(startTime.getTime() - timeDiff);
			} else {
				oNewDateTime = new Date(startTime.getTime() + timeDiff);
			}

			var oChangeData = {
				draggedShapeDates: shapeDates,
				lastDraggedShapeUid: selUid,
				newDateTime: startTime
			};

			// set undo button
			this.byId("idUndoBtn").setEnabled(true);
			c_this.ganttUndo.push(oChangeData);

			// set relations
			var sObjnr = selUid[0].match("PATH:(.*).SCHEME")[1];
			this._relations = [];
			this._relations.push(sObjnr);
			that.get_relation_parent(sObjnr);

			oGanttTable.fireShapeDrop({
				draggedShapeDates: shapeDates,
				lastDraggedShapeUid: selUid,
				newDateTime: oNewDateTime
			});
		},

		_createTimeAxis: function () {
			var date = new Date();

			return new sap.gantt.axistime.ProportionZoomStrategy({
				locale: new sap.ui.core.Locale("en_AU"),
				timeLineOptions: this._ZOOM_STRATEGY,
				timeLineOption: this._ZOOM_STRATEGY["1month"],
				visibleHorizon: new sap.gantt.config.TimeHorizon({
					startTime: date.getFullYear() + (date.getMonth()).toString().padStart(2, "0") + "01000000",
					endTime: "20220101000000"
				}),
				totalHorizon: new sap.gantt.config.TimeHorizon({
					startTime: date.getFullYear() + (date.getMonth()).toString().padStart(2, "0") + "01000000",
					endTime: "20220101000000"
				})
			});
		},

		get_relation_parent: function (destination) {
			var relations = this._treeModel.oData.Relations;
			for (var i = 0; i < relations.length; i++) {
				if (relations[i].Source === destination) {
					this._relations.push(relations[i].Source);
					this._relations.push(relations[i].Destination);
					that.get_relation_parent(relations[i].Destination);
				}
			}
		},

		get_relations_depend: function (oRelationsData, aNode, oTimesData, iDelta) {

			var get_children = function (oData, node, oTimes, accumulator, alloc) {
				var relat = [];
				var relatDestination = [];
				relat = oData.filter(row => row.Destination === node || row.Source === node);
				relatDestination = oData.filter(row => row.Destination === node);

				relat.forEach(function (row) {

					// if (accumulator.find(r => r.Source === row.Source && r.Destination === row.Destination))
					// 	return;

					// node - calling node
					// 

					var findmovedObjnr = function () {
						// var l = row.Source === node ? row.Destination : row.Source;
						// var test = alloc.find(r => r.delta_objnr === node);
						// return test ? test.delta_objnr : l;
						return node;
					}.bind(this);

					var currentObjnr = findmovedObjnr();
					var changeObjnr = currentObjnr === row.Source ? row.Destination : row.Source;
					var relatedObjnr = currentObjnr !== row.Source ? row.Destination : row.Source;
					var isMoveMaster = currentObjnr === row.Source ? true : false;
					// var isMaster = row.Source === node ? true : false;

					var timeCurrent = oTimes.find(r => r.Objnr === currentObjnr);
					var timeToChange = oTimes.find(r => r.Objnr === changeObjnr);

					var currentDelta = alloc.find(r => r.delta_objnr === currentObjnr);
					currentDelta = currentDelta ? currentDelta.delta : 0;
					var changedDelta = alloc.find(r => r.delta_objnr === changeObjnr);
					changedDelta = changedDelta ? changedDelta.delta : 0;

					var timeStart1 = row.Source === currentObjnr ? timeCurrent.Plfaz.getTime() + currentDelta : timeToChange.Plfaz.getTime() +
						changedDelta;
					var timeFinish1 = row.Source === currentObjnr ? timeCurrent.Plsez.getTime() + currentDelta : timeToChange.Plsez.getTime() +
						changedDelta;
					var timeStart2 = row.Source === currentObjnr ? timeToChange.Plfaz.getTime() + changedDelta : timeCurrent.Plfaz.getTime() +
						currentDelta;
					var timeFinish2 = row.Source === currentObjnr ? timeToChange.Plsez.getTime() + changedDelta : timeCurrent.Plsez.getTime() +
						currentDelta;

					let delta;

					switch (row.Relation) {
						case "FinishToStart":
							if (timeFinish1 > timeStart2)
								delta = timeFinish1 - timeStart2; //plus
							break;
						case "FinishToFinish":
							if (timeFinish1 < timeFinish2)
								delta = timeFinish1 - timeFinish2; // min 
							break;
						case "StartToStart":
							if (timeStart1 > timeStart2)
								delta = timeStart1 - timeStart2;
							break;
						default:
							delta = 0;
					}
					if (delta !== 0) {
						row["delta"] = isMoveMaster ? delta : -1 * delta; // destination moveddelta;
						row["delta_objnr"] = isMoveMaster ? row.Destination : row.Source;
						alloc.push({
							delta: row.delta,
							delta_objnr: row.delta_objnr
						});
					}
				});
				relat.forEach(function (row) {

					const relatedObjnr = row.Source === node ? row.Destination : row.Source;

					if (accumulator.find(r => r.Source === row.Source && r.Destination === row.Destination))
						return;

					accumulator.push(row);

					let relArray = [];
					if (row.Source === node && oData.find(r => r.Objnr === row.Destination)) {
						relArray = get_children(oData, relatedObjnr, oTimes, accumulator, alloc);
					} else if (oData.find(r => r.Objnr === row.Source))
						relArray = get_children(oData, relatedObjnr, oTimes, accumulator, alloc);

					relArray = relArray.filter(function (row) {
						return !relat.find(function (r) {
							return r.Source === row.Source && r.Destination === row.Destination;
						});
					});
					if (relArray.length > 0) {
						relat = relat.concat(relArray);
					}

				});

				return relat;
			}.bind(this);

			const acc = [];
			acc.push({
				delta: iDelta,
				delta_objnr: aNode
			});

			const up = get_children(oRelationsData, aNode, oTimesData, [], acc)
				.reduce(function (acc, row) {
					if (row.delta) acc.push(row);
					return acc;
				}, []);
			return up;

		},

		onClearSimulation: function () {

			var selIndex = that.byId("GanttProjectSimTable").getSelectedIndex();
			if (selIndex === -1)
				return;

			var cPath = that.byId("GanttProjectSimTable").getContextByIndex(selIndex).getPath();
			var children = Util.getChildren(that._treeModel.oData.gantt_rows, cPath);
			var nodeList = children.reduce(function (acc, r) {
				if (r.projBody[0].requirements === 1) acc.push(r.NodeKey);
				return acc;
			}, []).toString();

			that.getOwnerComponent().getModel("mainModel").callFunction(
				"/deallocateRes", {
				method: "GET",
				urlParameters: {
					parameter: "deallocate_proj",
					nodes: nodeList
				},
				success: function (oData, response) {
					c_this.getResourceAllocation("gantt_rows");
				}.bind(that),
				error: function (oError) { }
			});
		},

		onReloadSimulation: function () {

			srvMessages.show("Loading ...");

			var setGlobalVar = function (sAction, sValue, callFunc) {
				var oModel = that.getOwnerComponent().getModel("mainModel");
				return new Promise(
					function (resolve, reject) {
						oModel.callFunction("/backendfunction", {
							method: "GET",
							urlParameters: {
								Action: sAction,
								Name: "",
								Value: sValue
							},
							success: function (oData) {
								resolve(callFunc);
							}.bind(that)
						});
					}.bind(that));
			}.bind(that);

			Promise.all([
				// setGlobalVar('OPEN_GANTT', 'X'),
				setGlobalVar("IS_CAP_PLAN", c_this.isCapPlan().abapValue, function () {
					c_this.getResourceAllocation("rows");
				})
			]).then(function (actionList) {
				actionList.forEach(function (action) {
					if (action)
						action();
				}.bind(that));
			}.bind(that));

		},

		onAllocateSimulation: function () {

			var projIndex = this.byId("GanttProjectSimTable").getSelectedIndex();
			var resIndex = this.byId("GanttResourcesTable").getSelectedIndex();

			if (projIndex === -1 || resIndex === -1)
				return;
			c_this.setAllocationByIndex(projIndex, resIndex);

		},

		setAllocationByIndex: function (projIndex, resIndex) {
			that.getOwnerComponent().getModel("mainModel").callFunction(
				"/allocateRes", {
				method: "GET",
				urlParameters: {
					resNkey: that.byId("GanttResourcesTable").getContextByIndex(resIndex).getObject().NodeKey,
					objnr: that.byId("GanttProjectSimTable").getContextByIndex(projIndex).getObject().Objnr
				},
				success: function (oData, response) {
					c_this.getResourceAllocation("gantt_rows");
				}.bind(that),
				error: function (oError) { }
			});
		},

		getDuration: function (sPath) {
			const oStartFinish = Util.getChildren(that._treeModel.oData[sPath], "/" + sPath + "/nodes/0").reduce(function (acc, r) {
				acc.push({
					Type: r.Type,
					Objnr: r.Objnr,
					progressFinish: "",
					planMarkerDate: "",
					StartDate: r[sPath === "rows" ? "mainBody" : "projBody"][0].StartDate,
					FinishDate: r[sPath === "rows" ? "mainBody" : "projBody"][0].FinishDate
				});
				return acc;
			}, []);
			return oStartFinish;
		},

		fnTimeConverter: function (sTimestamp) {

			return new sap.gantt.misc.Format.abapTimestampToDate(sTimestamp);
		},

		fnTextTimeConverter: function (sTimeStart, sTimeFinish) {

			return new sap.gantt.misc.Format.abapTimestampToDate(new Date(sTimeStart - -((sTimeFinish - sTimeStart) / 2)));
		},

		fnToolTip: function (sObjnr, sTime, fTime) {
			if (sTime && fTime)
				return sObjnr + ": (" + sTime.toDateString() + " - " + fTime.toDateString() + ")";
			else
				return sObjnr;
		},

		fnShapeResize: function (oEvent) {

			var oShape = oEvent.getParameter("shape");
			var aNewTime = oEvent.getParameter("newTime");
			var sBindingPath = oShape.getBindingContext().getPath();
			var oTableGantt = oEvent.getSource(); //this.getView().byId("gantt");

			c_this.setElementNewDate(sBindingPath, aNewTime[0], aNewTime[1], oTableGantt);
		},

		fnUndo: function (oEvent) {

			////   gantt replace
			var oChangeData = c_this.ganttUndo.pop();
			if (oChangeData) {
				c_this.skipUndo = true;
				that.getView().byId("GanttProject").fireShapeDrop(oChangeData);
			}
			if (c_this.ganttUndo.length === 0) {
				that.byId("idUndoBtn").setEnabled(false);
			}
		},

		fnCalcType: function () {
			if (c_this._calcByRelation) {
				c_this._calcByRelation = false;
				that.byId("idCalcTypeBtn").setIcon("sap-icon://extra/references");
			} else {
				c_this._calcByRelation = true;
				that.byId("idCalcTypeBtn").setIcon("sap-icon://tree");
			}
		},

		fnShapeDrop: function (oEvent) {

			var projIndex;
			var resIndex;

			var rowId = sap.gantt.misc.Utility.parseUid(oEvent.getParameters().lastDraggedShapeUid).rowId;

			if (oEvent.getParameters().sourceGanttChart.getId() !== oEvent.getParameters().targetGanttChart.getId()) {

				var projChart = oEvent.getParameters().sourceGanttChart.getId().indexOf("Project") >= 0 ? oEvent.getParameters().sourceGanttChart :
					oEvent.getParameters().targetGanttChart;
				var resChart = oEvent.getParameters().sourceGanttChart.getId().indexOf("Resource") >= 0 ? oEvent.getParameters().sourceGanttChart :
					oEvent.getParameters().targetGanttChart;

				var pRows = projChart.getAggregation("table").getRows();

				projIndex = pRows.findIndex(function (row) {
					if (row.getBindingContext())
						return row.getBindingContext().getObject().Objnr === rowId;
				});
				resIndex = oEvent.getParameters().targetRow ? oEvent.getParameters().targetRow.getIndex() : oEvent.getParameters().targetShape.getParent()
					.getParent().getIndex();

				c_this.setAllocationByIndex(projIndex, resIndex);
				return;
			}

			var oTableGantt = oEvent.getSource(); //this.getView().byId("gantt");
			var oDataModel = oTableGantt.getModel();

			var oNewDateTime = oEvent.getParameter("newDateTime");
			var oDraggedShapeDates = oEvent.getParameter("draggedShapeDates");
			var sLastDraggedShapeUid = oEvent.getParameter("lastDraggedShapeUid");
			var oOldStartDateTime = oDraggedShapeDates[sLastDraggedShapeUid].time;
			var oOldEndDateTime = oDraggedShapeDates[sLastDraggedShapeUid].endTime;
			var iMoveWidthInMs = oNewDateTime.getTime() - oOldStartDateTime.getTime();
			if (oTableGantt.getGhostAlignment() === sap.gantt.dragdrop.GhostAlignment.End) {
				iMoveWidthInMs = oNewDateTime.getTime() - oOldEndDateTime.getTime();
			}

			var sMonthDiff = (oNewDateTime.getFullYear() * 12 + oNewDateTime.getMonth()) - (oOldStartDateTime.getFullYear() * 12 +
				oOldStartDateTime.getMonth());
			var sObjnr = oEvent.getParameter("lastDraggedShapeUid").match(/\[([^\[]+)\]$/)[1];
			//oEvent.getParameter('targetRow').getRowBindingContext().getObject().Objnr;
			// oEvent.getParameter('targetShape').getBindingContext().getObject().Objnr;

			var getBindingContextPath = function (sShapeUid) {
				var oParsedUid = sap.gantt.misc.Utility.parseUid(sShapeUid);
				return oParsedUid.shapeDataName;
			};

			var changes = [];

			Object.keys(oDraggedShapeDates).forEach(function (sShapeUid) {
				var sPath = getBindingContextPath(sShapeUid);
				var oOldDateTime = oDraggedShapeDates[sShapeUid].time;
				var oOldEndDateTime = oDraggedShapeDates[sShapeUid].endTime;
				var oNewDateTime = new Date(oOldDateTime.getTime() + iMoveWidthInMs);
				var oNewEndDateTime = new Date(oOldEndDateTime.getTime() + iMoveWidthInMs);

				// set undo button
				if (!c_this.skipUndo) {

					oDraggedShapeDates[sShapeUid].draggable = true;
					oDraggedShapeDates[sShapeUid].shapeUid = sShapeUid;
					oDraggedShapeDates[sShapeUid].time = oNewDateTime;
					oDraggedShapeDates[sShapeUid].endtime = oNewEndDateTime;

					var oChangeData = {
						draggedShapeDates: oDraggedShapeDates,
						lastDraggedShapeUid: [(sShapeUid)],
						newDateTime: oOldDateTime
					};
					this.byId("idUndoBtn").setEnabled(true);
					c_this.ganttUndo.push(oChangeData);
				}
				c_this.skipUndo = false;

				this._relations = this._treeModel.oData.Relations;

				var cPath = sPath.slice(0, sPath.length - 11); //sPath.replace("/mainBody/0", ""); // 
				var cHeader = sPath.match(/\/[^\/]*\/[^\/]*\/?$/)[0];
				var sDataPath = oEvent.getSource().getAggregation("table").getBinding().getPath().slice(1);

				var children = Util.getChildren(this._treeModel.oData[sDataPath], cPath);
				var sObjnr = sShapeUid.match("PATH:(.*).SCHEME")[1];
				var sType = children.find(row => row.Objnr = sObjnr).Type;
				var moveHierarcyScope = [];
				var moveRelationScope = [];
				var treePath = Util.getChildren(this._treeModel.oData[sDataPath], "/" + sDataPath + "/nodes/0");

				var getDates = function (oData) {

					return oData.reduce(function (acc, row) {
						var oRow = Object.assign({}, row); //copy object
						oRow.Plfaz = oDataModel.getProperty(row.path + cHeader).StartDate;
						oRow.Plsez = oDataModel.getProperty(row.path + cHeader).FinishDate;
						acc.push(oRow);
						return acc;
					}, []);
				}.bind(this);

				switch (sType) {
					case "PD":
						moveHierarcyScope = children;
					case "PR":
						moveHierarcyScope = children;
						// moveHierarcyScope.push(children.find(row => row.Objnr = sObjnr)); //children;
						break;
					case "NV":
						moveHierarcyScope = children;
						// var array = this._treeModel.oData.Relations.reduce(function (acc, obj) {
						// 	acc.push(Object.assign({}, obj));
						// 	return acc;
						// }, []);
						// moveRelationScope = that.get_relations_depend(array, sObjnr, getDates(treePath), iMoveWidthInMs);
						break;
					default:
						return;
				}
				treePath.forEach(function (element, index) {

					var needTimesUpdate = function (obj) {
						// this._treepath.find(r=>r.Objnr===moveRelationScope[0].delta_objnr).path.replace(/\/nodes\/\d{1,3}$/, '')

						var isRelationMove = moveRelationScope.reduce(function (acc, row) {
							if (row.delta_objnr === obj.Objnr)
								if (acc === 0)
									acc = row.delta;
								else if (acc < row.delta)
									acc = row.delta;
							return acc;
						}, 0);
						//isRelationMove === 0 ? false : isRelationMove;

						// .find(row => row.delta_objnr === obj.Objnr);

						var isHierMove = moveHierarcyScope.find(row => row.Objnr === obj.Objnr);
						var isDragged = obj.Objnr === sObjnr ? iMoveWidthInMs : false;

						if (isDragged)
							return isDragged;
						if (isRelationMove)
							return isRelationMove;
						if (isHierMove)
							return iMoveWidthInMs;

						return false;

					}.bind(this);

					var newDelta = needTimesUpdate(element);

					if (newDelta) {
						var oldStart = oDataModel.getProperty(element.path + cHeader).StartDate;
						var oldFinish = oDataModel.getProperty(element.path + cHeader).FinishDate;
						var oldProgressFinish = oDataModel.getProperty(element.path + cHeader).progressFinish;
						var oldPlanMarkerDate = oDataModel.getProperty(element.path + cHeader).planMarkerDate;

						if (oldStart && oldFinish && oldProgressFinish && oldProgressFinish && oldPlanMarkerDate) {
							var newStartTime = new Date(oldStart.getTime() + newDelta);
							var newFinishTime = new Date(oldFinish.getTime() + newDelta);
							c_this.setElementNewDate(element.path + cHeader, newStartTime, newFinishTime, oTableGantt);
							changes.push(oDataModel.getProperty(element.path));
						}
					}
				}.bind(this));

				if (sDataPath === "gantt_rows") {
					// this._treeModel.oData.oTreeRows = treePath;

					var objnrList = children.reduce(function (acc, r) {
						if (r.projBody[0].requirements === 1) acc.push(r.Objnr);
						return acc;
					}, []).toString();

					c_this.backendMove(sMonthDiff, objnrList);

				}

			}.bind(this));

			var timeToAbap = function (sTimestamp) {
				return new sap.gantt.misc.Format.dateToAbapTimestamp(sTimestamp);
			};

			var sourcePath = oEvent.getSource().getAggregation("table").getBinding().getPath().slice(1);
			if (sourcePath === "rows")
				c_this.sendChanges(changes);
		},

		backendMove: function (monthDiff, objnr) {

			that.getOwnerComponent().getModel("mainModel").callFunction(
				"/shiftResReq", {
				method: "GET",
				urlParameters: {
					objnr: objnr,
					moveBy: monthDiff
				},
				success: function (oData) {
					c_this.getResourceAllocation("gantt_rows");
				}.bind(that),
				error: function (oError) { }
			});
		},

		sendChanges: function (changes) {
			changes.forEach(function (element, index) {

				var start = sap.gantt.misc.Format.dateToAbapTimestamp(element.Plfaz);
				var finish = sap.gantt.misc.Format.dateToAbapTimestamp(element.Plsez);

				that.getOwnerComponent().getModel("mainModel").callFunction(
					"/redist", {
					method: "GET",
					urlParameters: {
						Objnr: element.Objnr,
						Plfaz: element.Plfaz,
						Plsez: element.Plsez,
						Count: index + 1,
						Total: changes.length
					},
					success: function (oData) {

						if (oData.Value === "DONE") {
							that.byId("GanttProjectTable").setSelectedIndex(that._sIndex);
						}
					}.bind(that),
					error: function (oError) { }
				});
			}.bind(that));
		}

	});

});