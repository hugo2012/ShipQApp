sap.ui.define([
	"com/noveco/pmwb/utils/Util",
	"sap/gantt/axistime/StepwiseZoomStrategy",
	"sap/gantt/config/TimeHorizon",
	"com/noveco/pmwb/utils/constParam",
	"../utils/persoUtils",
	"com/noveco/pmwb/custom/Label",

], function (Util, StepwiseZoomStrategy, TimeHorizon, constParam, persoUtils, customLabel) {
	"use strict";

	return {

		dateToAbap: function (d) {
			if (!d) { return null; }
			const year = d.getFullYear().toString(),
				month = (d.getMonth() + 1).toString().padStart(2, "0"),
				day = d.getDate().toString().padStart(2, "0");
			return year + month + day;
		},

		getGrpStartFinish: function (arr, props) {

			const params = props || {
				start: "StartDate",
				finish: "FinishDate"
			};

			if (!arr) {
				return {
					StartDate: new Date(),
					FinishDate: new Date()
				};
			}
			return arr.reduce(function (acc, row) {

				if (row[params.start]) {
					acc.StartDate = !acc.StartDate ? row[params.start] : acc.StartDate;
					acc.StartDate = new Date(Math.min(acc.StartDate.getTime(), row[params.start].getTime()));
				}
				if (row[params.finish]) {
					acc.FinishDate = !acc.FinishDate ? row[params.finish] : acc.FinishDate;
					acc.FinishDate = new Date(Math.max(acc.FinishDate.getTime(), row[params.finish].getTime()));
				}

				return acc;
			}, {});
		},

		fnStart: function (oDateFrom) {
			const currentDate = new Date();
			const outDate = new Date(currentDate.setFullYear(oDateFrom.getFullYear(), oDateFrom.getMonth(), oDateFrom.getDate()));
			outDate.setHours(0, 0, 0);
			outDate.setDate(1);
			outDate.setMonth(outDate.getMonth() - 1);
			return outDate;
		},

		fnFinish: function (oDateTo) {
			const currentDate = new Date();
			const outDate = new Date(currentDate.setFullYear(oDateTo.getFullYear(), oDateTo.getMonth(), oDateTo.getDate()));
			outDate.setHours(0, 0, 0);
			outDate.setDate(1);
			outDate.setMonth(outDate.getMonth() + 60);
			return outDate;
		},

		fnConstraintsBorder: function (row) {
			if (row?.Ntanf || row?.Ntend) { return "#ff66b8"; }
			if (row?.noSchedule || row.FinConf) { return "#909090"; }
			else { return null; }
		},

		dateToString: function (oDate) {
			return typeof (oDate) === "object" ? this.dateToAbap(oDate) + "000000" : oDate;
		},

		totalHorizonUpdate: function (oGantt, oData, initHorizon = false) {

			const horizon = this.getGrpStartFinish(oData, {
				start: "Plfaz",
				finish: "Plsez"
			});

			const checkUpdates = function (startDateProp, finishDateProp) { // Parameters  project start and finish dates
				if (!startDateProp || !finishDateProp) {
					return null;
				}
				let update = false;
				const horizonStart = oGantt.getAxisTimeStrategy().getTotalHorizon().getStartTime();
				const horizonFinish = oGantt.getAxisTimeStrategy().getTotalHorizon().getEndTime();
				const todayHorizon = this.dateToAbap(this.fnStart(new Date() > startDateProp ? startDateProp : new Date())) + "000000";
				const projectStartHorizon = this.dateToAbap(this.fnStart(startDateProp)) + "000000";  // Project Start Date
				const startRawDate = startDateProp;
				const finishRawDate = finishDateProp;
				const startDate = this.dateToAbap(startDateProp) + "000000";
				const finishDate = this.dateToAbap(finishDateProp) + "000000";

				const oDates = {
					startDate: horizonStart,
					finishDate: horizonFinish
				};

				if (startDate >= this.dateToAbap(new Date()) + "000000" && todayHorizon !== horizonStart) {
					update = true;
					oDates.startDate = todayHorizon;
				} else if (projectStartHorizon > horizonStart && horizonStart < todayHorizon) { // reduce start to today date gap
					update = true;
					oDates.startDate = todayHorizon; // projectStartHorizon;
				} else if (startDate <= horizonStart || initHorizon) { // <-|
					update = true;
					oDates.startDate = this.dateToAbap(this.fnStart(startRawDate)) + "000000"; //this.fnStart(startRawDate);
				}

				if (finishDate > horizonFinish || initHorizon) {
					update = true;
					oDates.finishDate = this.dateToAbap(this.fnFinish(finishRawDate)) + "000000"; //this.fnFinish(finishRawDate);
				}

				return update ? oDates : null;

			};

			const oDates = horizon.StartDate && horizon.FinishDate ? checkUpdates.call(this, horizon.StartDate, horizon.FinishDate) : null;
			if (!oDates) { return null; }

			const horizonRange = this._getVHParams(oGantt);

			if (initHorizon) {
				const oStrategy = new StepwiseZoomStrategy({
					totalHorizon: new TimeHorizon({
						startTime: this.dateToString(oDates.startDate),
						endTime: this.dateToString(oDates.finishDate)
					}),
					visibleHorizon: new TimeHorizon({
						startTime: this.dateToString(oDates.startDate),
						endTime: this.dateToString(new Date(sap.gantt.misc.Format.abapTimestampToDate(oDates.startDate).getTime() + this._getVHParams(
							oGantt).span))
					}),
					timeLineOptions: constParam.zoomStrategy(),
					timeLineOption: constParam.zoomStrategy().OneMonth,
				});

				//  fix reverse zoom leves
				const sZoomControlType = oGantt.getParent().getToolbar().getZoomControlType();
				oStrategy._updateZoomControlType(sZoomControlType);

				oGantt.setAxisTimeStrategy(oStrategy);
				oGantt.jumpToPosition(oStrategy.getVisibleHorizon().getStartTime());
				console.log("horizon update");
				// sap.ui.getCore().getEventBus().publish("ganttTree", "total_horizon_update", horizon);

			} else {
				oGantt.getAxisTimeStrategy().setTotalHorizon(new TimeHorizon({
					startTime: this.dateToString(oDates.startDate),
					endTime: this.dateToString(oDates.finishDate)
				}));

				oGantt.getAxisTimeStrategy().setVisibleHorizon(new TimeHorizon({
					startTime: this.dateToString(oDates.startDate),
					endTime: horizonRange.endTime
				}));
			}
			return oGantt.getAxisTimeStrategy().getTotalHorizon();
		},

		syncHorizon: function (oGanttChart) {

			const ganttCharts = oGanttChart.getParent().getGanttCharts();
			const baseStrategy = oGanttChart.getParent().getGanttCharts()[0].getAxisTimeStrategy();
			const sZoomControlType = oGanttChart.getParent().getToolbar().getZoomControlType();

			ganttCharts.forEach((chart) => {
				chart.setAxisTimeStrategy(this.createStepZoomStrategy(baseStrategy, sZoomControlType));
			});

			oGanttChart.getParent().getGanttCharts()[0].jumpToPosition(baseStrategy.getVisibleHorizon().getStartTime());
		},

		createStepZoomStrategy: function (baseStrategy, sZoomControlType) {

			const oStrategy = new StepwiseZoomStrategy({
				totalHorizon: new TimeHorizon({
					startTime: baseStrategy.getTotalHorizon().getStartTime(),
					endTime: baseStrategy.getTotalHorizon().getEndTime()
				}),
				visibleHorizon: new TimeHorizon({
					startTime: baseStrategy.getVisibleHorizon().getStartTime(),
					endTime: baseStrategy.getVisibleHorizon().getEndTime()
				}),
				timeLineOptions: baseStrategy.getTimeLineOptions(),
				timeLineOption: baseStrategy.getTimeLineOption()
			});

			oStrategy._updateZoomControlType(sZoomControlType);
			return oStrategy;
		},

		initAxitTimeHorizon: function (oGanttChart, oData) {

		},

		setVisibleHorison: function (oGanttChart, startDate, finishDate) {

			const horizonRange = this._getVHParams(oGanttChart, startDate, finishDate);
			if (horizonRange.update) {
				oGanttChart.jumpToPosition(horizonRange.startTime);
			}
		},

		_getVHParams: function (oGanttChart, positionDateProp, finishDate) {

			const oAxisTimeStrategy = oGanttChart.getAxisTimeStrategy();
			const oVisibleHorizon = oAxisTimeStrategy.getVisibleHorizon();

			const vStart = this.fnTimeConverter(oVisibleHorizon.getStartTime().slice(0, 8)).getTime();
			const vEnd = this.fnTimeConverter(oVisibleHorizon.getEndTime().slice(0, 8)).getTime();

			let todayDate = false;
			const range = {
				span: vEnd - vStart,
				startTime: oVisibleHorizon.getStartTime(),
				endTime: oVisibleHorizon.getEndTime()
			};

			let positionDate = positionDateProp;
			if (!positionDate) {
				positionDate = new Date();
				positionDate.setHours(0, 0, 0);
				positionDate.setDate(1);
				positionDate.setMonth(positionDate.getMonth() - 1);
				todayDate = true;

				range.start = positionDate;
				range.end = new Date(range.start.getTime() + range.span);
				range.startTime = this.dateToString(range.start);
				range.endTime = this.dateToString(range.end);
				range.update = true;

				return range;
			}

			// const delta = Math.floor(range.span / 2);
			// var correction4 = Math.floor(range.span / 4);
			// var correction8 = Math.floor(range.span / 8);
			const correction32 = Math.floor(range.span / 32);

			let leftLimit, delta;

			if (vStart < positionDate.getTime() && (vEnd - correction32) < positionDate.getTime()) {
				delta = (vEnd - correction32) - finishDate.getTime();
				leftLimit = new Date(vStart - delta);
				if (leftLimit > positionDate) { leftLimit = new Date(positionDate - correction32); }
			} else if (vStart > finishDate.getTime()) {
				leftLimit = new Date(positionDate - correction32);
			}

			if (leftLimit || todayDate) {
				range.start = todayDate ? positionDate : leftLimit;
				range.end = new Date(range.start.getTime() + range.span);
				range.startTime = this.dateToString(range.start);
				range.endTime = this.dateToString(range.end);
				range.update = true;
			}

			return range;
		},

		resetChart: function (oGanttChart) {
			oGanttChart.deselectShapes(oGanttChart.getSelectedShapeUid());
		},

		setTableBinding: function (sPath, oTable, levels = 2) {

			oTable.bindRows({
				path: sPath,
				parameters: {
					arrayNames: ["nodes"],
					numberOfExpandedLevels: levels
				}
			});
		},

		fnTextTimeConverter: function (sTimeStart, sTimeFinish) {

			return new sap.gantt.misc.Format.abapTimestampToDate(new Date(sTimeStart - -((sTimeFinish - sTimeStart) / 2)));
		},

		fnToolTip: function (sId, sTime, fTime, Einsa, Einse, Ntanf, Ntend) {

			let header = "Times";
			if (sTime && fTime) {
				header = header + "\nStart:\t  " + sTime.toDateString() + "\nFinish:\t" + fTime.toDateString();
				if (Ntanf || Ntend) {
					const fnConstr = (bStart, sValue) => {
						if (bStart) {
							switch (sValue) {
								case "1":
									return "Must start on";
								case "2":
									return "Cannot start before";
								case "3":
									return "Cannot start later";
								default:
									return null;
							}
						}
						else {
							switch (sValue) {
								case "1":
									return "Must finish on";
								case "2":
									return "Cannot finish before";
								case "3":
									return "Finish not later";
								default:
									return null;
							}
						}
					};
					header = header + "\n\nConstraints";
					header = Ntanf ? header + "\nStart:\t  " + fnConstr(true, Einsa) + "\t  " + Ntanf.toDateString() : header;
					header = Ntend ? header + "\nFinish:\t" + fnConstr(false, Einse) + "\t" + Ntend.toDateString() : header;
				}
				return header;
			} else { return header; }
		},

		setTableColumns: function (columnSettings) {
			const oTable = columnSettings.oTable,
				context = columnSettings.that,
				iconSet = columnSettings.iconSet,
				extraColumns = columnSettings.extraColumns,
				skipColumns = columnSettings.skipColumns,
				columnTextCorrection = columnSettings.columnTextCorrection,
				oDataModel = columnSettings.dataModel,
				sColumnDataPath = columnSettings.sColumnDataPath,
				columnOrder = columnSettings.columnOrder,
				sMetaTable = columnSettings.sMetaTable,
				bSaveLayout = columnSettings.bSaveLayout,
				sTabVariant = columnSettings.variant ? columnSettings.variant : "001",
				replaceLabels = columnSettings.labelReplace ? columnSettings.labelReplace : null,
				isUtilization = columnSettings.isUtilization;

			const oModel = oTable.getModel();
			const sTableId = oTable.getId().split("--").pop();

			const oEntity = oDataModel.getMetaModel().getODataEntityType(sMetaTable);
			let oData = oEntity.property.reduce(function (acc, row, index) {
				if (row["sap:gantt_visible"]) {
					if (!row["sap:gantt_order"]) { row["sap:gantt_order"] = index; }
					if (replaceLabels && replaceLabels[row.name]) { row["sap:label"] = replaceLabels[row.name]; }
					acc.push(row);
				}
				return acc;
			}, []);

			oData.push({
				name: "Status",
				"sap:gantt_order": "100",
				"sap:gantt_visible": "false",
				"sap:label": "Status",
				"sap:unicode": "false",
				type: "Edm.String"
			});

			// if (Util.testMode) {
			// 	oData.push({
			// 		name: "Id",
			// 		"sap:gantt_order": "100",
			// 		"sap:gantt_visible": "true",
			// 		"sap:label": "NodeId",
			// 		"sap:unicode": "false",
			// 		type: "Edm.String"
			// 	});
			// }

			if (extraColumns) {
				extraColumns.forEach((row) => {
					oData.push(row);
				});
			}
			oData = skipColumns?.length ? oData.filter(x => !skipColumns.includes(x.name)) : oData;
			if (columnOrder) {
				oData = columnOrder.reduce((acc, row, index) => {
					const col = oData.find(x => x.name === row);
					if (col) {
						col["sap:gantt_order"] = index + 1;
						acc.push(col);
					}
					return acc;
				}, []);
			}

			if (columnTextCorrection) {
				oData.forEach(function (colRow) {
					if (columnTextCorrection[colRow.name]) { colRow["sap:label"] = columnTextCorrection[colRow.name]; }
				});
			}
			oData.sort(function (a, b) {
				return parseFloat(+a["sap:gantt_order"]) - parseFloat(+b["sap:gantt_order"]);
			});
			oModel.setProperty("/" + sColumnDataPath, oData);
			oData.forEach((row) => {
				oTable.addColumn(this.columnFactory(row, sTableId + sTabVariant, iconSet, isUtilization));
			});
			if (!bSaveLayout) { return; }
			if (!context["_oTPC" + sTableId]) {

				const oUrlParameters = {
					Command: "GET",
					Control_id: sTableId + sTabVariant,
					Value: ""
				};

				// var oModel = this.getOwnerComponent().getModel('mainModel');

				oDataModel.callFunction(
					"/appperso", {
					method: "GET",
					urlParameters: oUrlParameters,
					success: (fData) => {
						const PersoData = fData.results?.length ? fData.results[0].PersoString : null;

						if (context["_oTPC" + sTableId]) { context["_oTPC" + sTableId].destroy(); }

						context["_oTPC" + sTableId] = new sap.ui.table.TablePersoController({
							table: oTable,
							persoService: persoUtils.PersoService(sTableId + sTabVariant, oDataModel, PersoData)
						});

					},
					error: function (oError) { }
				});
				oTable.addCustomData(new sap.ui.core.CustomData({ // PersoService: customDataKey
					key: "persoKey",
					value: "PersoTable"
				}));
			}
		},

		getPerso: function (sTableId) {
			return this["_oTPC" + sTableId];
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

		fnAllocatedText: function (sText) {
			return sText ? sText + "%" : "";
		},

		fnTimeConverter: function (sTimestamp) {
			return new sap.gantt.misc.Format.abapTimestampToDate(sTimestamp);
		},

		fnAllocMessage: function (alloc, notAlloc) {
			return "Allocated:" + alloc + "\n" + "Not Allocated: " + notAlloc;
		},

		fnProjTreeColor: function ({ Type, noSchedule }) {
			if (noSchedule) { return "sapUiLegend9"; }
			if (Type === "PD") { return "sapUiLegend11"; }
			if (Type === "PR") { return "sapUiLegend1"; }
			if (Type === "NV") { return "sapUiLegend7"; }
			if (Type === "NP") { return "sapUiLegend7"; }
			return "sapUiLegend9";
		},

		fnMilestoneFill: function (bVisible, onTime) {
			if (!bVisible) { return "#0000"; }
			return !onTime ? "#b00" : "#1a4e80";
		},

		fnFormatEmptyString: function (sText) {
			return sText ? sText : "";
		},

		fnUtilizationNodeVisibility: function (sType, sRequirents) {
			return (sType === "PD" || sType === "PR" || sType === "NV") && +sRequirents === 1 ? 1 : 0;
		},

		fnEditable: function (isEditable, row) {
			if (!isEditable || row?.noSchedule || row?.Type === "NE" || row?.Type === "ACT" || row?.Type === "WC_CAP") { return false; }
			return true;
		},

		fnResizable: function (isEditable, row) {
			if (!isEditable || row?.noSchedule || row?.Type === "NE" || row?.Type === "OR" || row?.Type === "NP") { return false; }
			return true;
		},

		fnSelectEditable: function (bEditable, row) {
			return row.Type === "NP" && bEditable && !row.noSchedule ? true : false;
		},

		fnSelectionChange: function (event) {

			const oDataModel = this.getOwnerComponent().getModel("mainModel");

			oDataModel.callFunction(
				"/schedType", {
				method: "GET",
				urlParameters: {
					objnr: event.getSource().getModel().oData.elementDetail.Objnr,
					type: event.getParameter("selectedItem").getKey()
				},
				success: function (oData, response) {
					sap.ui.getCore().getEventBus().publish("gantt", "schedType", event);
				}
			});
		},

		fnCheckDateEditable: function (sEdit, row, fieldName) {
			if (!row || !sEdit || row.noSchedule || row.NoSchedule || row.Type === "NE" || row.Type === "OR") {
				return false;
			} else if (row.Type === "NP") {
				return fieldName === "Plfaz" ? row.SchedType !== "2" : row.SchedType !== "1";
			}
			return true;
		},

		columnFactory: function (oContext, sTableName, iconSet = "resources", isUtilization) {

			// sId, sHide, oContext, sColId
			const sColId = sTableName + "--" + oContext.name;
			const sName = oContext.name;
			const sType = oContext.type;
			const sLabel = oContext["sap:label"];
			const bVisible = oContext["sap:gantt_visible"] === "true";
			let sColumnWidth = "5rem";

			switch (sName) {
				case "POST1":
					sColumnWidth = "15rem";
					break;
				case "Description":
				case "Ktext":
					sColumnWidth = "20rem";
					break;
				case "Plfaz":
				case "Plsez":
					sColumnWidth = "8rem";
					break;
				case "ProjId":
					sColumnWidth = "9rem";
					break;
				case "AVAILABLE_HRS":
				case "ALLOCATED_HRS":
				case "NOT_ALLOCATED_HRS":
				case "REQUIRED_HRS":
				case "SchedType":
				case "DurationScheduled":
					sColumnWidth = "5rem";
					break;
				case "DurationNormalUnit":
					sColumnWidth = "4rem";
					break;
				case "SELECT_ROW":
					sColumnWidth = "3.1rem";
					break;
				case "EXCEPTION":
				case "FILTER":
					sColumnWidth = "3rem";
					break;
				default:
					sColumnWidth = "7em";
			}

			const oDateFormat = new sap.ui.model.type.Date({
				pattern: "dd-MM-yyyy"
			});

			const filterVisible = function (sTable) {

				if (sTable === "GanttProjectSimTable") { return "{header>/resGantt/proFilter}"; }
				else if (sTable === "GanttResourcesTable") { return "{header>/resGantt/resFilter}"; }
				else { return true; }
			};

			const toolTipVisible = function (sTable) {
				return (sTable === "GanttProjectSimTable" || sTable === "GanttResourcesTable") ? true : false;
			};

			const oTreeColumnFormat = () => {

				let eIcon;
				switch (sName) {
					case "Description":
					case "Ktext":
					case "POST1":

						const oIcon = new sap.ui.core.Icon({
							src: {
								path: "Type",
								formatter: function (v) {
									return constParam.treeIcon(v);
								}
							},
							color: {
								parts: [{
									path: "Type"
								}, {
									path: "SELECT_ROW"
								}, {
									path: "IconColor"
								}],
								formatter: function (v, used, iconColor) {
									if (iconColor) { return iconColor; }
									if ((v === "PER" || v === "WC") && used) { return "#008cff"; }
									return constParam.treeIconColor(v);
								}
							},
							width: "30px",
							visible: true
						});

						let oText, oText1, oText2;

						oText = new customLabel({
							text: { path: sName },
							disabled: { path: "", formatter: (row) => row?.Type !== "PD" && row?.Type !== "00" && (!row?.PlanAllowed || row?.StatusBansFcast) },
							design: { path: "Type", formatter: (v) => v === "PD" || v === "00" ? "Bold" : "Standard" },
							visible: {
								parts: [{
									path: "Type"
								}, {
									path: "isLink"
								}],
								formatter: function (_, isLink) {
									return !isLink;
								}
							}
						});

						if (isUtilization) {

							oText1 = new sap.m.Link({
								text: {
									path: sName
								},
								press: function (oEvent) {
									sap.ui.getCore().getEventBus().publish("gantt", "navigateById", oEvent);
								},
								visible: {
									parts: [{
										path: "Type"
									}, {
										path: "isLink"
									}],
									formatter: function (oType, isLink) {
										return !!(["PD", "PR", "NV", "NP"].includes(oType) && isLink);
									}
								},

							}).addStyleClass("hyperLinkColor novLnkMargin");

							oText2 = new sap.m.Label({
								text: {
									path: "ProjId"
								},
								visible: {
									path: "Type",
									formatter: function (oType) {
										return !!(["PD", "PR", "NV", "NP"].includes(oType));
									}
								},
							}).addStyleClass("novLnkMargin").addStyleClass("novTopPadding");

							oText = new sap.m.VBox({
								items: [oText, oText1,
									oText2
								]
							});
						}

						const oHbox1 = new sap.m.HBox({
							items: [
								oIcon,
								oText
							],
						}).addStyleClass("alignSelf-Centre");
						return oHbox1;
					case "ARBPL":
					case "RES_NAME":

						return !isUtilization ?
							new sap.m.Label({
								text: {
									path: sName
								}
							}) : new sap.m.Link({
								text: {
									path: sName
								},
								press: function (oEvent) {
									sap.ui.getCore().getEventBus().publish("gantt", "navigateById", oEvent);
								},
								visible: {
									path: "hideSelect"
								},
								enabled: {
									path: "Type",
									formatter: function (oType) {
										return !!(["PD", "PR", "NV", "NP"].includes(oType));
									}
								}
							}).addStyleClass("hyperLinkColor novLnkMargin");

					case "ExceptionIndicator":
						eIcon = new sap.ui.core.Icon({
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
							width: "15px",
							visible: true
						});
						return eIcon;
					case "EXCEPTION":
						eIcon = new sap.ui.core.Icon({
							// src: 'sap-icon://circle-task-2',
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
							width: "15px",
							visible: "{=${Type}==='ACT'?false:true}",
						}).addStyleClass("alignCenter");
						return eIcon;
					case "Plfaz":
					case "Plsez":
						if (sColId.indexOf("GanttProjectTable") !== -1) {
							const eDatePicker = new sap.m.DatePicker({
								dateValue: "{" + sName + "}",
								displayFormat: "dd/MM/yy",
								placeholder: "-",
								editable: {
									parts: [{
										path: "header>/ctrl/edit"
									}, {
										path: ""
									}],
									formatter: (sEdit, row) => {
										return this.fnCheckDateEditable(sEdit, row, sName);
										// if (!row || !sEdit || row.NoSchedule) { return false; }
										// const isEditableType = row.Type !== "NE" && row.Type !== "OR";
										// const checkShedType = !(sName === "Plfaz" && row.Type === "NP" && row.SchedType === "2" || sName === "Plsez" && row.Type === "NP" && row.SchedType === "1");
										// return isEditableType && checkShedType;
									}
								},
								change: function (event) {
									sap.ui.getCore().getEventBus().publish(sName, "datePicker", event);
								},
								visible: {
									parts: [{
										path: "Type"
									}],
									formatter: function (Type) {
										return Type !== "00" && Type !== "ML";
									}

								}
							});
							return eDatePicker;
						} else {
							return new sap.m.Label({
								text: {
									path: sName,
									type: oDateFormat
								}
							});
						}
					case "DurationScheduled":
						const inputTextField = new sap.m.Input({
							value: {
								path: sName,
								type: Util.floatType()
							},
							change: function (event) {
								sap.ui.getCore().getEventBus().publish("gantt", "inputDuration", event);
							},
							visible: {
								path: "Type",
								formatter: function (oType) {
									return !!(oType !== "00" && oType !== "ML");
								},
							},
							editable: {
								parts: [{
									path: "header>/ctrl/edit"
								}, {
									path: ""
								}],
								formatter: function (sEdit, row) {
									if (!row || !sEdit || row.NoSchedule) { return false; }
									const isEditableType = row.Type !== "NE" && row.Type !== "OR" && row.Type !== "NP";
									const isActual = false; //!!(actStart && actFinish);		
									return sEdit && isEditableType && !isActual;
								},
							}
						});
						return inputTextField;
					case "REQUIRED_HRS":
					case "ALLOCATED_HRS":
						return new sap.m.Label({
							text: {
								path: sName,
								type: Util.floatType() //oNumberFormat0
							},
							design: {
								path: "reqShape",
								formatter: function (req) {
									return req ? "Bold" : "Standard";
								}
							},
							wrapping: false,
						});
					case "SELECT_ROW":
						const chkBox = new sap.m.CheckBox({
							selected: {
								path: sName,
							},
							select: function (event) {
								sap.ui.getCore().getEventBus().publish("gantt", "selectRow", event);
							},
							partiallySelected: {
								path: "PARTIAL_ROW"
							},
							visible: {
								path: "hideSelect",
								formatter: function (fldHide) {
									return !fldHide;
								}
							},
							enabled: {
								parts: [{
									path: "header>/ctrl/edit"
								}, {
									path: "header>/resGantt/allocDisable"
								}],
								formatter: function (bEdit, allocDisable) {
									if (isUtilization) {
										return bEdit;
									} else {
										return bEdit && !allocDisable;
									}
								}

							}

						}).addStyleClass("alignCenter");
						return chkBox;
					case "SELECT_BOX":
					case "FILTER":
						jQuery.sap.require("sap.ui.core.TooltipBase");
						const toggleButton = new sap.m.ToggleButton({
							icon: "sap-icon://filter",
							pressed: {
								path: sName
							},
							press: function (event) {
								sap.ui.getCore().getEventBus().publish("gantt", "filter", event);
							},
							enabled: filterVisible(sTableName),
							visible: {
								path: "RES_NAME",
								formatter: function (name) {
									return !!name;
								}
							},
							tooltip: !toolTipVisible(sTableName) ? null : {
								path: "toolTip",
								formatter: function (name) {
									if (Array.isArray(name)) { return name.join("\n"); }
									return name;
								}
							}
						}).addStyleClass("filterIcon").addStyleClass("alignCenter");
						return toggleButton;
					case "Status":
						const infoLabel = new sap.tnt.InfoLabel({
							text: {
								path: sName
							},
							renderMode: "Narrow",
							colorScheme: {
								parts: [{
									path: "ActualStartDate"
								}, {
									path: "PocActual"
								}
								],
								formatter: function (iDate, iActual) {
									if (iDate) {
										return +iActual >= 100 ? 3 : 2;
									} else if (+iActual === 0) {
										return 1;
									} else if (+iActual >= 100) {
										return 3;
									} else {
										return 2;
									}
								}
							},
							displayOnly: true,
							width: "6rem",
							visible: {
								parts: [{
									path: "Type"
								}],
								formatter: function (Type) {
									return Type !== "00" ? true : false;
								}

							}
						});
						return infoLabel;
					case "SchedType":
						const selectSchedule = new sap.m.Select({
							autoAdjustWidth: true,
							selectedKey: { path: "SchedType" },
							items: [
								new sap.ui.core.Item({
									key: "1",
									text: "Forward"
								}),

								new sap.ui.core.Item({
									key: "2",
									text: "Backwards"
								})
							],
							visible: {
								parts: [{
									path: "Type"
								}],
								formatter: function (oType) {
									return oType === "NP";
								}
							},

							change: event => {
								const oDataModel = event.getSource().getModel("mainModel");
								const row = event.getSource().getBindingContext().getObject();
								oDataModel.callFunction(
									"/schedType", {
									method: "GET",
									urlParameters: {
										objnr: row.Objnr,
										type: event.getParameter("selectedItem").getKey()
									},
									success: function (oData, response) {
										sap.ui.getCore().getEventBus().publish("gantt", "schedType", event);
									}
								});
							}
						});

						const textSchedule = new sap.m.Label({
							text: {
								parts: [{
									path: "SchedType"
								}],
								formatter: function (oType) {
									if (oType === "1") { return "Forward"; }
									else if (oType === "2") { return "Backwards"; }
									else { return ""; }
								},
								type: new sap.ui.model.type.String()
							},
							visible: {
								parts: [{
									path: "Type"
								}],
								formatter: function (oType) {
									return oType !== "NP";
								}
							},
						});
						const oHboxType = new sap.m.HBox({
							items: [
								selectSchedule,
								textSchedule
							]
						});
						return oHboxType;
				}
				return null;
			};

			let hAlign;
			if (["ExceptionIndicator", "EXCEPTION", "CHECK_BOX", "SELECT_ROW"].includes(sName)) {
				hAlign = "Center";
			} else if (sType.includes("Decimal")) {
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
				// autoResizable: false,
				label: new sap.m.Label({
					text: sLabel
				}),

				template: oTreeColumnFormat() || new customLabel({
					text: {
						path: sName,
						type
					},
					wrapping: false,
					disabled: { path: "", formatter: (row) => row?.Type !== "PD" && row?.Type !== "00" && (!row?.PlanAllowed || row?.StatusBansFcast) },
					design: { path: "Type", formatter: (v) => v === "PD" || v === "00" ? "Bold" : "Standard" }
				}),
				hAlign
			});

		}

	};

});