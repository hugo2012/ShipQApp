/*global Chart*/
/*global Gauge*/

/*global that*/

// 01 - draw01 - Budget Overrun Speedo
// 02 - draw02 - Budget | EAC %-change: Original vs Current Period (Columns )
// 03 - draw03 - EAC Change: Current vs Previous Period (Horizontal Bars)
// 04 - draw04 - Earned Value: Schedule Variance as %
// 05 - draw05 - EAC as Stacked Horizontal Bar: Actuals + Committed + CTC
// 06 - draw06 - Procurement Status: Completed vs Open vs Not Committed P.O
// 07 - draw07 - Plan By Per. Accuracy: Actuals vs Plan for all Past Period
// 08 - draw08 - Plan By Per. Accuracy: Actuals vs Plan Previous Period Only
// 09 - draw09 - Profit, % Change: Original vs Prev. Period vs Current Period
// 10 - draw10 - Estimating Accuracy: Orig. Estimate vs Curr. Budget
// 11 - draw11 - Time: Cumulative Future Costs and Revenue
// 12 - draw12 - Time: Cumulative Future Cash In and Cash Out
// 13 - draw13 - Time: S-Curve and Bars on Future Costs vs Cash ( In & Out 
// 14 - draw14 - Time: Past Progr: Cumul.Bars, Sched. Variance by period
// 15 - draw15 - Budget Change %: Previous vs Current Period (Columns)
// 16 - draw16 - EAC Change %: Previous vs Current Period (Columns )
// 17 - draw17 - Plan By Per. Accuracy: Act vs Plan: All Past and Prev.Period
// 18 - draw18 - Plan and Actual Costs vs Plan and Actual POC
// 19 - draw19 - Revenue / Budget vs EAC (Doughnut)
// 20 - draw20 - Overall Chart: Main Financial KPIs (Bars)
// 20 - draw21 - Purchase Orders Total Actual & Open Commited stacked

sap.ui.define([
	"com/noveco/pmwb/utils/Util",
	"sap/viz/ui5/format/ChartFormatter",
	"sap/viz/ui5/api/env/Format",
	"sap/ui/core/format/NumberFormat",
	"com/noveco/pmwb/utils/Chart",
	"com/noveco/pmwb/utils/Gauge",
	// "com/noveco/pmwb/utils/gauge",
	// "com/noveco/pmwb/utils/gauge.min"
], function (Util, ChartFormatter, Format, NumberFormat, ChartJS, GaugeJS) {
	"use strict";

	const c = {
		clrCashInLight: "#64c740", //GreenDark
		clrCashInDark: "#64c740", //GreenLight
		clrCashOutLight: "#ff8f8f", //RedLight
		clrCashOutDark: "#ff5454", //Dark Red 
		clrCashBal: "#ffec63", //Yellow
		clrCurBudget: "#7EA8DE", //Blue
		clrEac: "#C6DE7F", //Green
		clrInvoiced: "#dff0af",
		clrCtc: "#FFE570", //Yellow
		clrOpenCommitment: "#fff5c9",
		clrPastPlanCosts: "#84c4b1",
		clrActCost: "#C4B3EC", //Melrose Purple
		clrCommitments: "#A9CCC5", //Opal (green)
		clrActRevenue: "#C7AC89", //Brown
		clrPlanRevenue: "#DC8ABC", //Purple
		clrShdVariation: "#de7e7e", //red
		clrError: "#ff7f80", //Error red
		clrWarning: "#ffd968", //Warning Yellow
		clrGood: "#7ecc93" //Good greeen
	};

	const palColor = [c.clrCurBudget, c.clrEac, c.clrCtc, c.clrActCost, c.clrCommitments, c.clrActRevenue, c.clrPlanRevenue]; // CurBudget Eac Ctc ActCost Commitments ActRev PlanRev
	const SHORTFLOAT_0 = "SHORTFLOAT_0";
	const palColor_S = [c.clrError, c.clrWarning, c.clrGood]; // [error warning good]

	const VAL_AXIS_TITLE = false;
	const VAL_AXIS_VISIBLE = true;
	const VAL_AXIS_ALINE = true;
	const VAL_AXIS_LABEL_FONT = "12px";

	return {

		setValueAxis: function (vizProperties, dualLine) {

			const templateValueAxis = {
				visible: VAL_AXIS_VISIBLE,
				title: {
					visible: VAL_AXIS_TITLE
				},
				axisLine: {
					visible: VAL_AXIS_ALINE
				},
				label: {
					style: {
						fontSize: VAL_AXIS_LABEL_FONT
					},
					formatString: SHORTFLOAT_0
				}
			};

			const templateGeneral = {
				background: {
					color: "#f9fdff"
				},
				// layout: {
				// 	paddingBottom: 0,
				// 	paddingTop: 0
				// }
			};

			function getValue(template, modObj) {
				const entries = Object.entries(template);
				entries.forEach(function (row) {
					if (typeof row[1] !== "object" && !modObj[row[0]]) { modObj[row[0]] = row[1]; }
					else if (typeof row[1] === "object") {
						modObj[row[0]] = {};
						getValue(row[1], modObj[row[0]]);
					}
				});
			};

			if (!vizProperties.valueAxis) {
				vizProperties.valueAxis = {};
			}
			if (!vizProperties.valueAxis2) {
				vizProperties.valueAxis2 = {};
			}
			getValue(templateValueAxis, vizProperties.valueAxis);
			if (dualLine) {
				getValue(templateValueAxis, vizProperties.valueAxis2);
			}

			if (!vizProperties.general) { vizProperties.general = {}; }
			getValue(templateGeneral, vizProperties.general);

			return vizProperties;
		},

		text: function (text) {
			return Util.resText(text);
		},

		autoMin: function (vizFrame) {

			try {

				const dataSetData = vizFrame.getDataset().getBindingInfo("data").binding.getContexts();

				const measures = vizFrame.getDataset().getAggregation("measures").reduce(function (acc, feed) {
					acc[feed.getName()] = feed.getBindingInfo("value").binding.getPath();
					return acc;
				}, {});

				const fields = vizFrame.getFeeds().reduce(function (acc, feed) {
					if (feed.getProperty("type") === "Measure" && feed.getProperty("uid") === "valueAxis") {
						acc.valueAxis = feed.getProperty("values").reduce((a, v) => {
							a.push(measures[v]);
							return a;
						}, []);
					}
					else if (feed.getProperty("type") === "Measure" && feed.getProperty("uid") === "valueAxis2") {
						acc.valueAxis2 = feed.getProperty("values").reduce((a, v) => {
							a.push(measures[v]);
							return a;
						}, []);
					}
					return acc;
				}, {});

				const getMin = function (dataSet, feeds) {

					const values = dataSet.reduce((acc, row) => {

						feeds.forEach(function (feedDataValue) {
							const a = row.getObject()[feedDataValue];
							if (a !== undefined) { acc.push(a); }
						});
						return acc;
					}, []);

					const max = Math.max.apply(Math, values);
					const min = Math.min.apply(Math, values);
					const axisDelta = (max - min) / 10;
					const minTick = axisDelta < 1 ? 1 : axisDelta < 10 ? 5 : axisDelta < 100 ? 10 : axisDelta < 1000 ? 500 : 1000;

					if (min - axisDelta <= 0) { return 0; }
					else {
						return parseInt((min - axisDelta) / minTick, 10) * minTick;
					}
				};

				if (dataSetData.length > 0) {
					vizFrame.setVizScales([{
						feed: "valueAxis",
						min: getMin(dataSetData, fields.valueAxis)
					}]);
				}

				if (fields.valueAxis2) {
					vizFrame.setVizScales([{
						feed: "valueAxis2",
						min: getMin(dataSetData, fields.valueAxis2)
					}]);
				}

			} catch (error) {
				console.log("autoMinError");
			}
		},

		formatPattern: function () {
			const {
				groupingSeparator
			} = Util.getLocationSettings();
			if (!this._formatPattern) {
				const chartFormatter = ChartFormatter.getInstance();
				chartFormatter.registerCustomFormatter(SHORTFLOAT_0, function (value) {
					const shortFloat = sap.ui.core.format.NumberFormat.getFloatInstance({
						style: "standard",
						maxFractionDigits: 0,
						preserveDecimals: false,
						groupingSeparator
					});
					return shortFloat.format(value);
				});
				//apply
				Format.numericFormatter(chartFormatter);
				this._formatPattern = true;
			}
			return ChartFormatter.DefaultPattern;
		},

		numberLocal: function (value, decimal = 0) {
			const {
				groupingSeparator,
				decimalSeparator
			} = Util.getLocationSettings();
			const oFormat = sap.ui.core.format.NumberFormat.getFloatInstance({
				groupingEnabled: true,
				groupingSeparator,
				decimalSeparator,
				minFractionDigits: decimal,
				maxFractionDigits: decimal,
				preserveDecimals: false
			});
			return oFormat.format(parseFloat(value));
		},

		colorPalete: function (measures) {

			return measures.reduce(function (acc, row) {

				switch (row) {
					case "Start":
					case "Finish":
					case this.text("T64"): //start
					case this.text("T65"): // finish	
						acc.push(c.clrError);
						break;
					case this.text("g_text_current_budget_m"):
						acc.push(c.clrCurBudget);
						break;
					case this.text("g_text_eac_m"):
						acc.push(c.clrEac);
						break;
					case this.text("g_text_actual_cost_s"):
					case this.text("g_text_actual_cost_m"):
					case this.text("g_text_actual_cost_me_m"):
					case this.text("g_text_actual_cost_td_m"):
						// case "Actual Cost":
						acc.push(c.clrActCost);
						break;
					case this.text("g_text_ctc_m"):
						acc.push(c.clrCtc);
						break;
					case this.text("g_text_commitments_m"):
						acc.push(c.clrCommitments);
						break;
					case this.text("g_text_actual_revenue_m"):
						acc.push(c.clrActRevenue);
						break;
					case this.text("g_text_plan_revenue_m"):
						acc.push(c.clrPlanRevenue);
						break;
					case this.text("g_text_cash_in_cum"):
						acc.push(c.clrCashInLight);
						break;
					case this.text("g_text_cash_out"):
					case this.text("g_text_cash_out_cum"):
						acc.push(c.clrCashOutLight);
						break;
					default:
						console.log(row);
						acc.push("#000");
				}
				return acc;
			}.bind(this), []);
		},

		getPalColor: function () {
			return palColor;
		},

		getPalCOlor_S: function () {
			return palColor_S;
		},

		colors: function () {
			return c;
		},

		mapKpiFields: function (rData) {
			const oResults = rData.KPICardGraph.results.map(row => ({
				...row,
				PeriodName: row.Period,
				FinalTotalCost: row.EAC,
				FinalTotalCostCum: row.EacCum,
				CurrentRevenue: row.Revenue,
				CurrentRevenueCum: row.RevenueCum
			}));
			delete rData.KPICardGraph;
			//  mapping compatibility
			return {
				...rData,
				KPIPeriod: {
					results: oResults
				},
				ActualCostMe: rData.CostActualMe,
				PlanCost: rData.CurrentBudgetCum,
				ActualCost: rData.CostActualMe,
				SchedVar: rData.Bcwp - rData.Bcws,
				ActualPOC: rData.PocActual,
				SchedVarPer: rData.Bcws === 0 ? "0" : ((rData.Bcwp - rData.Bcws) / rData.Bcws) * 100,
				PlanPOC: rData.PocPlan,
				OriginalBudget: rData.OriginalEstimate,
				RevenuePlanToPeriod: rData.RevenueCurrentPlan
			};
		},

		getChartTypes: function () {
			return ["column", "column", "dual_bar", "dual_column", "100_stacked_bar", "pie",
				"column", "column", "stacked_combination", "dual_column", "combination", "combination",
				"combination", "combination", "column", "column", "dual_column", "dual_column", "donut", "column"
			];
		},

		getToolTip: function (oVizFrame, formatType = "SHORTFLOAT_0") {
			const oTooltip = new sap.viz.ui5.controls.VizTooltip({});
			oTooltip.connect(oVizFrame.getVizUid());
			oTooltip.setFormatString(formatType === "SHORTFLOAT_0" ? SHORTFLOAT_0 : this.formatPattern()[formatType]);
		},

		selectEvent: function (oVizFrame, oModel, sDiamention) {

			const select_deselect = function () {
				const property = {
					plotArea: {
						dataPointStyle: {
							rules: []
						}
					}
				};

				const oVizProperty = oVizFrame.getVizProperties();

				oVizProperty.plotArea.dataPointStyle = oVizProperty.plotArea.dataPointStyle ? oVizProperty.plotArea.dataPointStyle : {};
				oVizProperty.plotArea.dataPointStyle.rules = oVizProperty.plotArea.dataPointStyle.rules ? oVizProperty.plotArea.dataPointStyle.rules : [];

				oVizProperty.plotArea.dataPointStyle.rules = oVizProperty.plotArea.dataPointStyle.rules
					.reduce(function (acc, row) {
						if (!row.dataContext || row.dataContext._context_row_number === undefined) { acc.push(row); }
						return acc;
					}, []);

				oVizFrame.vizSelection().forEach((val) => {
					const obj = {
						dataContext: val.data,
						properties: {
							dataLabel: true
						}
					};
					oVizProperty.plotArea.dataPointStyle.rules.push(obj);
				});

				const oVizSelection = oVizFrame.vizSelection();

				if (oVizSelection.length !== 0) { this._selection = true; }
				oVizFrame.vizUpdate({
					properties: oVizProperty //property
				});
				oVizFrame.vizSelection(oVizSelection);

			}.bind(this);

			oVizFrame.attachSelectData(oModel.oData.data, function (oEvent) {
				if (this._selection) {
					this._selection = false;
					return;
				}
				select_deselect();
			}.bind(this));

			oVizFrame.attachDeselectData(oModel.oData.data, function (oEvent) {
				if (this._selection) {
					this._selection = false;
					return;
				}
				select_deselect();
			}.bind(this));

		},

		draw_01: function (that, sCanvas, sValue, sTitle) {

			if (!that._gauge) {
				var ctx = document.getElementById(sCanvas);
				var oGaugeLimits = [50, 100, 105, 150];
				var oGaugeColors = [c.clrGood, c.clrWarning, c.clrError];
				var oTextColor = ["#289e47", "#c99c16", "#fc5c53"];

				var sTextColor = "";

				oGaugeLimits.forEach(function (value, index) {
					if (index > 0) {
						if (oGaugeLimits[index - 1] <= +sValue && value >= +sValue) {
							sTextColor = oTextColor[index - 1];
						}
					}
				}.bind(this));

				that._gauge = new Chart(ctx, {
					type: "tsgauge",
					data: {
						datasets: [{
							backgroundColor: oGaugeColors,
							borderWidth: 0,
							gaugeData: {
								value: parseFloat(sValue).toFixed(1),
								valueColor: sTextColor,
								valueConverter: this.numberLocal,
							},
							gaugeLimits: oGaugeLimits
						}]
					},
					options: {
						events: [],
						showMarkers: true,
						maintainAspectRatio: false,
						arrowLength: "15rem",
						title: {
							display: true,
							text: sTitle,
							position: "top",
							padding: 20,

							fontColor: "#000",
							fontSize: 12,
						},
					}
				});
			} else {
				var oGauge = that._gauge;
				oGauge.config.data.datasets[0].gaugeData.value = parseFloat(sValue).toFixed(1);
				oGauge.config.data.datasets[0].gaugeData.valueColor = sTextColor;
				oGauge.config.options.title.text = sTitle;
				oGauge.update({
					duration: 0,
					lazy: true
				});
			}
		},

		draw03: function (oModel, sChartType, oVizFrame) {
			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Name",
					value: "{Name}"
				}],
				measures: [{
					name: "EAC",
					value: "{EAC}"
				}, {
					name: "EACPrev",
					value: "{EACPrev}"
				}, {
					name: "Change",
					value: "{Change}"
				}],
				data: {
					path: "/c03"
				}
			});

			var vizProperties = {

				plotArea: {
					dataLabel: {
						visible: true,
						formatString: SHORTFLOAT_0
					},
					gap: {
						groupSpacing: 0,
						innerGroupSpacing: 0
					},
					dataPointSize: {
						max: 15,
						min: 2
					},
				},

				categoryAxis: {
					visible: false,
					title: {
						visible: false
					}
				},
				valueAxis2: {
					visible: true,
					scale: {
						fixedRange: true,
						minValue: -20,
						maxValue: 20
					},
					title: {
						visible: false
					}
				},

				legendGroup: {
					layout: {
						position: "left"
					}

				},
				legend: {
					visible: true
				},

				title: {
					text: this.text("G03"),
					visible: true,
					style: {
						fontSize: "14px"
					}
				},
			};

			this.setValueAxis(vizProperties);

			var feedValue = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": ["EAC", "EACPrev"]
			}),
				feedValue2 = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "valueAxis2",
					"type": "Measure",
					"values": ["Change"]
				}),
				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["Name"]
				}),
				feedColor = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "color",
					"type": "Dimension",
					"values": ["Name"]
				});

			this.getToolTip(oVizFrame);

			oVizFrame.setModel(oModel);
			oVizFrame.setVizType(sChartType);
			oVizFrame.setDataset(oDataset);
			oVizFrame.setVizProperties(vizProperties);

			oVizFrame.destroyFeeds();
			oVizFrame.addFeed(feedValue);
			oVizFrame.addFeed(feedValue2);
			oVizFrame.addFeed(feedCategory);

		},

		draw04: function (oModel, sChartType, oVizFrame) {

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Name",
					value: "{Name}"
				}],
				measures: [{
					name: this.text("g_text_bcws_m"),
					value: "{Bcws}"
				}, {
					name: this.text("g_text_bcwp_m"),
					value: "{Bcwp}"
				}, {
					name: this.text("g_text_eva_sched_var_s"),
					value: "{Sched.Var}"
				}],
				data: {
					path: "/c04"
				}
			});

			var vizProperties = {

				plotArea: {
					dataLabel: {
						visible: true,
						formatString: SHORTFLOAT_0,
						// 	hideWhenOverlap: false,
						style: {
							fontSize: "11px"
						},
						gap: {
							groupSpacing: 0.5,
							innerGroupSpacing: 0
						},
					},
					dataPointSize: {
						max: 64,
						min: 8,
					},
				},
				general: {},
				categoryAxis: {
					visible: false,
					title: {
						visible: false
					}
				},
				legendGroup: {
					layout: {
						position: "left"
					}
				},
				legend: {
					visible: true,
					// ignoreNoValue: true,
					// maxNumOfItems: 2,
					isScrollable: false
				}
			};

			this.setValueAxis(vizProperties);

			var feedValue = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": [this.text("g_text_bcws_m"), this.text("g_text_bcwp_m")]
			}),
				feedValue2 = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "valueAxis2",
					"type": "Measure",
					"values": [this.text("g_text_eva_sched_var_s")]
				}),

				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["Name"]
				}),
				feedColor = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "color",
					"type": "Dimension",
					"values": ["Name"]
				});

			var oPopover = new sap.viz.ui5.controls.Popover({});
			oPopover.connect(oVizFrame.getVizUid());

			this.getToolTip(oVizFrame);

			oVizFrame.setVizType(sChartType);
			oVizFrame.setModel(oModel);
			oVizFrame.setDataset(oDataset);
			oVizFrame.setVizProperties(vizProperties);
			// oVizFrame.setVizScales(vizScales);

			oVizFrame.destroyFeeds();
			oVizFrame.addFeed(feedValue);
			oVizFrame.addFeed(feedValue2);
			oVizFrame.addFeed(feedCategory);
			// oVizFrame.addFeed(feedColor);

		},

		draw05: function (oModel, sChartType, oVizFrame) {

			var setMeasure = [{
				name: "Value",
				value: "{Value}"
			}];

			var setDimentions = [{
				name: "series",
				value: "{series}"
			}, {
				name: "Name",
				value: "{Name}"
			}];

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: setDimentions,
				measures: setMeasure,
				data: {
					path: "/c05"
				}
			});

			var vizProperties = {

				plotArea: {
					dataLabel: {
						visible: true,
						formatString: SHORTFLOAT_0
					},
					dataPointSize: {
						min: 5
					}
				},
				legendGroup: {
					layout: {
						position: "bottom"
					}
				},
				valueAxis: {
					visible: false,
				}
			};

			this.setValueAxis(vizProperties);

			var feedValue = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": ["Value"]
			}),
				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["series"]
				}),
				feedColor = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "color",
					"type": "Dimension",
					"values": ["Name"]
				});

			var oPopover = new sap.viz.ui5.controls.Popover({});
			oPopover.connect(oVizFrame.getVizUid());

			this.getToolTip(oVizFrame, "STANDARDPERCENT_MFD2");

			// var oModel = new sap.ui.model.json.JSONModel();
			// oModel.setData(dataSet);
			oVizFrame.setVizType(sChartType);
			oVizFrame.setModel(oModel);
			oVizFrame.setDataset(oDataset);
			oVizFrame.setVizProperties(vizProperties);
			// oVizFrame.setVizScales(vizScales);

			oVizFrame.destroyFeeds();
			oVizFrame.addFeed(feedValue);
			oVizFrame.addFeed(feedCategory);
			oVizFrame.addFeed(feedColor);

		},

		draw06: function (oModel, sChartType, oVizFrame) {

			//      3. Create Viz dataset to feed to the data to the graph
			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Name",
					value: "{Name}"
				}],

				measures: [{
					name: "Value",
					value: "{Value}"
				}],

				data: {
					path: "/c06"
				}
			});

			//      4.Set Viz properties
			var vizProperties = {
				title: {
					text: "PO",
					visible: false,
					style: {
						fontSize: "14px"
					}
				},
				plotArea: {
					colorPalette: [c.clrCurBudget, c.clrCommitments, c.clrCtc],
					// radius: 0.4,
					dataLabel: {
						visible: true,
						distance: "5px",
						type: "value",
						formatString: SHORTFLOAT_0
					}
				},
				general: {
					layout: {
						paddingBottom: "0",
						paddingTop: "12"
					}
				},
				dataLabel: {
					visible: true
				},
				legend: {
					showFullLabel: true
				},
				legendGroup: {
					layout: {
						position: "right",
						maxWidth: "0.50"
					},
					forceToShow: true
				}
			};

			this.setValueAxis(vizProperties);

			var feedSize = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "size",
				"type": "Measure",
				"values": ["Value"]
			}),
				feedColor = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "color",
					"type": "Dimension",
					"values": ["Name"]
				});

			var oPopover = new sap.viz.ui5.controls.Popover({});
			oPopover.connect(oVizFrame.getVizUid());

			this.getToolTip(oVizFrame);

			oVizFrame.setVizType(sChartType);
			oVizFrame.setModel(oModel);
			oVizFrame.setDataset(oDataset);
			oVizFrame.setVizProperties(vizProperties);
			// oVizFrame.setVizScales(vizScales);

			oVizFrame.destroyFeeds();
			oVizFrame.addFeed(feedSize);
			oVizFrame.addFeed(feedColor);

		},

		draw07: function (oModel, sChartType, oVizFrame, sPath) {

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Name",
					value: "{Name}"
				}],
				measures: [{
					name: "Value",
					value: "{Value}"
				},],
				data: {
					path: sPath ? sPath : "/c07"
				}
			});

			var vizProperties = {

				plotArea: {
					dataLabel: {
						visible: true,
						formatString: SHORTFLOAT_0,
						style: {
							fontSize: "11px"
						}
					},
					dataPointStyle: {
						rules: [{
							dataContext: {
								Name: "Actual"
							},
							properties: {
								color: c.clrCtc,
							},
							displayName: this.text("g_text_actual_cost_m")
						}, {
							dataContext: {
								Name: "Plan"
							},
							properties: {
								color: c.clrCtc,
								pattern: "diagonalStripe"
							},
							displayName: this.text("g_text_plan_cost_s")
						}]
					}
				},
				categoryAxis: {
					visible: true,
					title: {
						visible: false
					}
				},
				legendGroup: {
					layout: {
						position: "bottom"
					}
				},
				legend: {
					visible: false
				},
				title: {
					text: this.text("G01"), //"Past Cost Plan Accuracy: Actual vs Plan",  
					visible: true,
					style: {
						fontSize: "12px"
					}
				}

			};

			this.setValueAxis(vizProperties);

			var feedValue = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": ["Value"]
			}),
				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["Name"]
				});

			this.getToolTip(oVizFrame);

			// var oModel = new sap.ui.model.json.JSONModel();
			// oModel.setData(dataSet);

			oVizFrame.setVizType(sChartType);
			oVizFrame.setModel(oModel);
			oVizFrame.setDataset(oDataset);
			oVizFrame.setVizProperties(vizProperties);
			// oVizFrame.setVizScales(vizScales);

			oVizFrame.destroyFeeds();
			oVizFrame.addFeed(feedValue);
			// oVizFrame.addFeed(feedValue2);
			oVizFrame.addFeed(feedCategory);

		},

		draw08: function (oModel, sChartType, oVizFrame) {
			this.draw07(oModel, sChartType, oVizFrame, "/c08");
		},

		draw09: function (oModel, sChartType, oVizFrame) {

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Name",
					value: "{name}"
				}],
				measures: [{
					name: "Value",
					value: "{ path: 'value', formater: '.formatFloat'}"
				}, {
					name: "Delta",
					value: "{ path: 'delta', formater: '.formatFloat'}"
				}],
				data: {
					path: "/c09"
				}
			});

			//	this.selectEvent(oVizFrame, oModel, 'Period');

			var vizProperties = {
				plotArea: {
					gap: {
						barSpacing: 0.2,
						groupSpacing: 0.2,
						innerGroupSpacing: 0,
					},
					dataPointSize: {
						max: 96,
						min: 5
					},
					dataPointStyle: {
						rules: [{
							dataContext: {
								Name: this.text("T82"), //"Original"
								Value: "*"
							},
							properties: {
								color: "#f5bade",
								dataLabel: true
							}
						}, {
							dataContext: {
								Name: this.text("T84"), //"Prev.Period"
								Value: "*"
							},
							properties: {
								color: "#f5a6d6",
								dataLabel: true
							}
						}, {
							dataContext: {
								Name: this.text("T83"), //"Current Period"
								Value: "*"
							},
							properties: {
								color: c.clrPlanRevenue,
								dataLabel: true
							}
						}, {
							dataContext: {
								Name: this.text("g_text_original_estimate_"), //"Original Estimate",
								Value: "*"
							},
							properties: {
								color: "#9dc3f5",
								dataLabel: true
							}
						}, {
							dataContext: {
								Name: this.text("g_text_current_budget_m"), //"Current Budget",
								Value: "*"
							},
							properties: {
								color: c.clrCurBudget,
								dataLabel: true
							}
						},],
						others: {
							properties: {
								color: "#737373",
							},
							displayName: "{Delta}",
						}
					},
					dataLabel: {
						formatString: SHORTFLOAT_0,
						renderer: function (oLabel) {

							if (oLabel.ctx.measureNames === "Delta") {
								var data = this.oData.c09 ? this.oData.c09 : [];
								data.forEach(function (row) {
									if (row.name === oLabel.ctx.Name) {
										oLabel.text = row["label"] ? row["label"] + " %" : null;
										if (row["label"] > 0) { oLabel.styles.fill = "#016e15"; }
										else if (row["label"] < 0) { oLabel.styles.fill = "#a80202"; }
									}
								}.bind(this));
							} else if (oLabel.ctx.Name === Util.resText("T82") || oLabel.ctx.Name === Util.resText("T84") || oLabel.ctx.Name === Util.resText(
								"T83")) {
								oLabel.text = oLabel.text + " %";
							}
						}.bind(oModel),
						visible: true,
						hideWhenOverlap: false,
						// formatString: "###,###.#"
					},
					line: {
						isSmoothed: true
					},
					colorPalette: [c.clrPlanRevenue, c.clrPlanRevenue, c.clrPlanRevenue],
					dataShape: {
						primaryAxis: ["bar", "line"]
					}
				},
				title: {
					visible: false
				},
				general: {
					layout: {
						padding: 0
					}
				},
				legend: {
					visible: false
				},
				categoryAxis: {
					visible: true,
					title: {
						visible: false
					}
				}
			};

			this.setValueAxis(vizProperties);

			var feedValue = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": ["Value", "Delta"]
			}),
				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["Name"]
				});

			this.getToolTip(oVizFrame);

			// 

			oVizFrame.setVizType(sChartType);
			oVizFrame.setModel(oModel);
			oVizFrame.setDataset(oDataset);
			oVizFrame.setVizProperties(vizProperties);
			// oVizFrame.setVizScales(vizScales);

			oVizFrame.destroyFeeds();
			oVizFrame.addFeed(feedValue);
			oVizFrame.addFeed(feedCategory);

		},

		draw10: function (oModel, sChartType, oVizFrame) {

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Name",
					value: "{Name}"
				}],
				measures: [{
					name: this.text("g_text_current_budget_m"),
					value: "{curBudget}"
				}, {
					name: Util.resText("g_text_original_estimate_"),
					value: "{orgBudget}"
				}, {
					name: Util.resText("S14"),
					value: "{Change}"
				}],
				data: {
					path: "/c10"
				}
			});

			var vizProperties = {

				plotArea: {
					dataLabel: {
						visible: true,
						style: {
							fontSize: "11px"
						},
						formatString: SHORTFLOAT_0
					},
					dataPointStyle: {
						rules: [{
							dataContext: {
								[this.text("g_text_current_budget_m")]: "*"
							},
							properties: {
								color: c.clrCurBudget
							}
						}, {
							dataContext: {
								[Util.resText("g_text_original_estimate_")]: "*"
							},
							properties: {
								color: "#a4c2e7",
								pattern: "diagonalLightStripe"
							}
						}, {
							dataContext: {
								[Util.resText("S14")]: {
									min: 0
								}
							},
							properties: {
								color: c.clrError
							}
						}, {
							dataContext: {
								[Util.resText("S14")]: {
									max: 0
								}
							},
							properties: {
								color: c.clrGood
							}
						}]
					},
					colorPalette: [c.clrEac, c.clrCtc]
				},
				categoryAxis: {
					visible: false,
					title: {
						visible: false
					}
				},

				legendGroup: {
					layout: {
						position: "bottom"
					}

				},
				legend: {
					visible: false
				},
				title: {
					text: Util.resText("G02"), //"Estimating Accuracy: Original Estimate vs Current Budget",
					visible: true,
					style: {
						fontSize: "14px"
					},
					layout: {
						respectPlotPosition: false
					}
				}
			};

			this.setValueAxis(vizProperties);

			var feedValue = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": [Util.resText("g_text_original_estimate_"), this.text("g_text_current_budget_m")]
			}),
				feedValue2 = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "valueAxis2",
					"type": "Measure",
					"values": [Util.resText("S14")]
				}),
				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["Name"]
				}),
				feedColor = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "color",
					"type": "Dimension",
					"values": ["Name"]
				});

			var oPopover = new sap.viz.ui5.controls.Popover({});
			oPopover.connect(oVizFrame.getVizUid());

			this.getToolTip(oVizFrame);

			// var oModel = new sap.ui.model.json.JSONModel();
			// oModel.setData(dataSet);
			oVizFrame.setVizType(sChartType);
			oVizFrame.setModel(oModel);
			oVizFrame.setDataset(oDataset);
			oVizFrame.setVizProperties(vizProperties);
			// oVizFrame.setVizScales(vizScales);

			oVizFrame.destroyFeeds();

			oVizFrame.addFeed(feedValue);
			oVizFrame.addFeed(feedValue2);
			oVizFrame.addFeed(feedCategory);
			// oVizFrame.addFeed(feedColor);

		},

		draw11: function (oModel, sChartType, oVizFrame) {
			const oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Period",
					value: "{Period}"
				}],
				measures: [{
					name: this.text("g_text_eac_m"), //'Est.At Compl.',
					value: "{ path: 'EAC', formater: '.formatFloat'}"
				}, {
					name: this.text("g_text_current_budget_m"), //'Current Budget',
					value: "{ path: 'CurrentBudget', formater: '.formatFloat'}"
				}, {
					name: this.text("g_text_plan_revenue_m"), //'Plan Revenue',
					value: "{ path: 'Revenue', formater: '.formatFloat'}"
				}, {
					name: "Est.At Compl. Cum",
					value: "{ path: 'EacCum', formater: '.formatFloat'}"
				}, {
					name: "Current Budget Cum",
					value: "{ path: 'CurrentBudgetCum', formater: '.formatFloat'}"
				}, {
					name: "Plan Revenue Cum",
					value: "{ path: 'RevenueCum', formater: '.formatFloat'}"
				}],
				data: {
					path: "/c11"
				}
			});

			this.selectEvent(oVizFrame, oModel, "Period");

			var vizProperties = {
				plotArea: {
					gap: {
						barSpacing: 0.2,
						groupSpacing: 0.2,
						innerGroupSpacing: 0,
					},
					dataPointSize: {
						max: 96,
						min: 5
					},
					dataLabel: {
						visible: false,
						hideWhenOverlap: false,
						position: "outsideFirst",
						formatString: SHORTFLOAT_0
					},
					dataPointStyle: {
						rules: [{
							dataContext: {
								measureNames: this.text("g_text_eac_m"),
							},
							properties: {
								dataLabel: true
							}
						}, {
							dataContext: {
								measureNames: "Est.At Compl. Cum",
							},
							properties: {
								dataLabel: true
							}
						}]
					},
					line: {
						isSmoothed: true
					},
					colorPalette: [c.clrEac, c.clrCurBudget, c.clrPlanRevenue],
					dataShape: {
						primaryAxis: ["bar", "bar", "bar", "line"]
					}
				},
				title: {
					text: "Per Period",
					visible: false
				},
				general: {
					layout: {
						padding: 0
					}
				},
				legendGroup: {
					layout: {
						position: "right"
					}
				},
				categoryAxis: {
					visible: true,
					title: {
						visible: false
					}
				}
			};

			this.setValueAxis(vizProperties);
			var feedValue = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": [this.text("g_text_eac_m"), this.text("g_text_current_budget_m"), this.text("g_text_plan_revenue_m")]
			}),
				feedValue1 = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "valueAxis",
					"type": "Measure",
					"values": ["Est.At Compl. Cum", "Current Budget Cum", "Plan Revenue Cum"]
				}),
				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["Period"]
				});

			this.getToolTip(oVizFrame);

			oVizFrame.setVizType(sChartType);
			oVizFrame.setModel(oModel);
			oVizFrame.setDataset(oDataset);
			oVizFrame.setVizProperties(vizProperties);

			oVizFrame.destroyFeeds();
			oVizFrame.addFeed(feedValue);
			oVizFrame.addFeed(feedValue1);
			oVizFrame.addFeed(feedCategory);

		},

		draw12: function (oModel, sChartType, oVizFrame) {
			this.draw13(oModel, sChartType, oVizFrame);
		},

		draw13: function (oModel, sChartType, oVizFrame) {

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Period",
					value: "{Period}"
				}],
				measures: [{
					name: Util.resText("g_text_cash_in"), //'Cash In',
					value: "{ path: 'CashIn', formater: '.formatFloat'}"
				}, {
					name: Util.resText("g_text_cash_out"), //'Cash Out',
					value: "{ path: 'CashOut', formater: '.formatFloat'}"
				}, {
					name: Util.resText("T79"), //'Ballance',
					value: "{ path: 'CashBallance', formater: '.formatFloat'}"
				}, {
					name: Util.resText("g_text_cash_in_cum"), //'Cash In Cum.',
					value: "{ path: 'CashInCum', formater: '.formatFloat'}"
				}, {
					name: Util.resText("g_text_cash_out_cum"), //'Cash Out Cum.',
					value: "{ path: 'CashOutCum', formater: '.formatFloat'}"
				},],
				data: {
					path: "/c12"
				}
			});

			this.selectEvent(oVizFrame, oModel, "Period");

			var vizProperties = {
				plotArea: {
					dataLabel: {
						visible: false,
						position: "outsideFirst",
						formatString: SHORTFLOAT_0,
						hideWhenOverlap: false
					},

					dataPointStyle: {
						rules: [{
							dataContext: {
								measureNames: Util.resText("g_text_cash_out") //"Cash Out"
							},
							properties: {
								dataLabel: true
							},
						}, {
							dataContext: {
								measureNames: Util.resText("g_text_cash_out_cum") //Cash Out Cum."
							},
							properties: {
								dataLabel: true
							}
						}]
					},

					gap: {
						barSpacing: 0.2,
						groupSpacing: 0.2,
						innerGroupSpacing: 0,
					},
					dataPointSize: {
						max: 96,
						min: 5
					},
					line: {
						isSmoothed: true
					},
					colorPalette: [c.clrCashInLight, c.clrCashOutLight, c.clrCashBal],
					dataShape: {
						primaryAxis: ["bar", "bar", "bar", "line"]
					}
				},

				general: {
					layout: {
						paddingBottom: 0
					}
				},

				title: {
					text: "Cash",
					visible: false
				},
				legendGroup: {
					layout: {
						position: "right"
					}
				},
				categoryAxis: {
					visible: true,
					title: {
						visible: false
					}
				}
			};

			this.setValueAxis(vizProperties);

			var feedValue = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": [Util.resText("g_text_cash_in"), Util.resText("g_text_cash_out"), Util.resText("T79")]
			}),
				feedValue1 = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "valueAxis",
					"type": "Measure",
					"values": [Util.resText("g_text_cash_in_cum"), Util.resText("g_text_cash_out_cum")]
				}),
				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["Period"]
				});

			this.getToolTip(oVizFrame);

			// var oModel = new sap.ui.model.json.JSONModel();
			// oModel.setData(dataSet);

			oVizFrame.setVizType(sChartType);
			oVizFrame.setModel(oModel);
			oVizFrame.setDataset(oDataset);
			oVizFrame.setVizProperties(vizProperties);
			// oVizFrame.setVizScales(vizScales);

			oVizFrame.destroyFeeds();
			oVizFrame.addFeed(feedValue);
			oVizFrame.addFeed(feedValue1);
			oVizFrame.addFeed(feedCategory);

		},

		draw14: function (oModel, sChartType, oVizFrame) {

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Period",
					value: "{PeriodName}"
				}],
				measures: [{
					name: Util.resText("g_text_bcws_m"), //'BCWS',
					value: "{ path: 'Bcws', formater: '.formatFloat'}"
				}, {
					name: Util.resText("g_text_bcwp_m"), //'BCWP',
					value: "{ path: 'Bcwp', formater: '.formatFloat'}"
				}, {
					name: Util.resText("g_text_eva_sched_var_s"), //'Sched.Var',
					value: "{ path: 'SchedVariance', formater: '.formatFloat'}"
				}, {
					name: Util.resText("g_text_bcws_cum_s"), //'BCWS Cum',
					value: "{ path: 'BcwsCum', formater: '.formatFloat'}"
				}, {
					name: Util.resText("g_text_bcwp_cum_s"), //'BCWP Cum',
					value: "{ path: 'BcwpCum', formater: '.formatFloat'}"
				}, {
					name: Util.resText("g_text_eva_sched_var_cum_"), //'Sched.Var Cum',
					value: "{ path: 'SchedVarianceCum', formater: '.formatFloat'}"
				}],
				data: {
					path: "/c14"
				}
			});

			var oPopover = new sap.viz.ui5.controls.Popover({});
			oPopover.connect(oVizFrame.getVizUid());

			this.selectEvent(oVizFrame, oModel, "Period");

			var vizProperties = {

				plotArea: {
					dataLabel: {
						visible: false,
						position: "outsideFirst",
						formatString: SHORTFLOAT_0,
						hideWhenOverlap: false
					},
					line: {
						isSmoothed: true
					},
					dataShape: {
						primaryAxis: ["bar", "bar", "bar", "line"]
					},
					colorPalette: [c.clrCurBudget, c.clrEac, c.clrShdVariation, c.clrCurBudget, c.clrEac, c.clrShdVariation],
					dataPointSize: {
						max: 96,
						min: 8,
					},
					isSmoothed: true
					// gap: {
					// 	barSpacing: 0,
					// 	groupSpacing: 1,
					// 	innerGroupSpacing: 0
					// }
				},
				title: {
					text: "",
					visible: false
				},

				legendGroup: {
					layout: {
						position: "right"
					}
				},
				categoryAxis: {
					visible: true,
					title: {
						visible: false
					}
				},
				valueAxis2: {
					visible: true,
					title: {
						visible: false
					}
				},
			};

			this.setValueAxis(vizProperties, true);

			var feedValue = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": [Util.resText("g_text_bcws_m"), Util.resText("g_text_bcwp_m"), Util.resText("g_text_eva_sched_var_s"),
				Util.resText("g_text_bcws_cum_s"), Util.resText("g_text_bcwp_cum_s"), Util.resText("g_text_eva_sched_var_cum_")
				]
			}),

				feedValue1 = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "valueAxis",
					"type": "Measure",
					"values": [Util.resText("g_text_bcws_m"), Util.resText("g_text_bcwp_m"), Util.resText("g_text_eva_sched_var_s")]
				}),

				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["Period"]
				});

			this.getToolTip(oVizFrame);

			oVizFrame.setVizType(sChartType);
			oVizFrame.setModel(oModel);
			oVizFrame.setDataset(oDataset);
			oVizFrame.setVizProperties(vizProperties);

			// oVizFrame.addFeed(feedValue1);
			oVizFrame.addFeed(feedValue);
			oVizFrame.addFeed(feedCategory);
		},

		draw15: function (oModel, sChartType, oVizFrame) {

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Name",
					value: "{Name}"
				}],
				measures: [{
					name: "Value",
					value: "{Value}"
				},],
				data: {
					path: "/c15"
				}
			});

			var vizProperties = {

				plotArea: {
					dataLabel: {
						visible: true,
						formatString: SHORTFLOAT_0,
						style: {
							fontSize: "11px"
						}
					},
					dataPointStyle: {
						rules: [{
							dataContext: {
								Name: Util.resText("T83") //"Current Period"
							},
							properties: {
								color: c.clrCurBudget,
							},
							displayName: Util.resText("T83")
						}, {
							dataContext: {
								Name: Util.resText("T84") //"Prev. Period"
							},
							properties: {
								color: c.clrCurBudget,
								pattern: "diagonalStripe"
							},
							displayName: Util.resText("T84")
						}]
					}
				},
				categoryAxis: {
					visible: true,
					title: {
						visible: false
					}
				},
				legendGroup: {
					layout: {
						position: "bottom"
					}
				},
				legend: {
					visible: false
				},
				title: {
					text: Util.resText("g_text_difference") + this.text("g_text_current_budget_m"), //"Current Budget Difference",
					visible: true,
					style: {
						fontSize: "12px"
					}
				}

			};

			this.setValueAxis(vizProperties);

			var feedValue = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": ["Value"]
			}),
				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["Name"]
				});

			this.getToolTip(oVizFrame);

			oVizFrame.setVizType(sChartType);
			oVizFrame.setModel(oModel);
			oVizFrame.setDataset(oDataset);
			oVizFrame.setVizProperties(vizProperties);

			oVizFrame.destroyFeeds();
			oVizFrame.addFeed(feedValue);
			oVizFrame.addFeed(feedCategory);

		},

		draw16: function (oModel, sChartType, oVizFrame) {

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Name",
					value: "{Name}"
				}],
				measures: [{
					name: "Value",
					value: "{Value}"
				},],
				data: {
					path: "/c16"
				}
			});

			var vizProperties = {

				plotArea: {
					dataLabel: {
						visible: true,
						formatString: SHORTFLOAT_0,
						style: {
							fontSize: "11px"
						}
					},
					dataPointStyle: {
						rules: [{
							dataContext: {
								Name: Util.resText("T83")
							},
							properties: {
								color: c.clrEac,
							},
							displayName: Util.resText("T83")
						}, {
							dataContext: {
								Name: Util.resText("T84")
							},
							properties: {
								color: c.clrEac,
								pattern: "diagonalStripe"
							},
							displayName: Util.resText("T84")
						}]
					}
				},
				categoryAxis: {
					visible: true,
					title: {
						visible: false
					}
				},
				legendGroup: {
					layout: {
						position: "bottom"
					}
				},
				legend: {
					visible: false
				},
				title: {
					text: "Estim.At Compl.Difference",
					visible: true,
					style: {
						fontSize: "12px"
					}
				}

			};

			this.setValueAxis(vizProperties);

			var oFeeds = [];
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": ["Value"]
			}));
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "categoryAxis",
				"type": "Dimension",
				"values": ["Name"]
			}));

			this.initGraph(oModel, oDataset, oVizFrame, oFeeds, vizProperties, sChartType);

		},

		draw17: function (oModel, sChartType, oVizFrame) {

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Name",
					value: "{Name}"
				}],
				measures: [{
					name: "ActualCost",
					value: "{ActualCost}"
				}, {
					name: "PlanCost",
					value: "{PlanCost}"
				}, {
					name: "Difference",
					value: "{Difference}"
				},

				],
				data: {
					path: "/c17"
				}
			});

			var vizProperties = {

				plotArea: {
					dataLabel: {
						visible: true,
						formatString: SHORTFLOAT_0,
						style: {
							fontSize: "11px"
						}
					},
					dataPointStyle: {
						rules: [{
							dataContext: {
								Name: Util.resText("T83")
							},
							properties: {
								color: c.clrCurBudget,
							},
							displayName: Util.resText("T83")
						}, {
							dataContext: {
								Name: Util.resText("T84")
							},
							properties: {
								color: c.clrCurBudget,
								pattern: "diagonalStripe"
							},
							displayName: Util.resText("T84")
						}]
					}
				},
				categoryAxis: {
					visible: true,
					title: {
						visible: false
					}
				},
				legendGroup: {
					layout: {
						position: "right"
					}
				},
				legend: {
					visible: true
				},
				title: {
					text: Util.resText("G01"), //"Past Cost Plan Accuracy: Actual vs Plan",
					visible: true,
					style: {
						fontSize: "12px"
					}
				}

			};

			this.setValueAxis(vizProperties);

			var oFeeds = [];
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": ["ActualCost", "PlanCost"]
			}));
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis2",
				"type": "Measure",
				"values": ["Difference"]
			}));
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "categoryAxis",
				"type": "Dimension",
				"values": ["Name"]
			}));

			this.initGraph(oModel, oDataset, oVizFrame, oFeeds, vizProperties, sChartType);

		},

		draw18: function (oModel, sChartType, oVizFrame) {

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Name",
					value: "{Name}"
				}],
				measures: [{
					name: Util.resText("g_text_plan_costs"), // 'Planed Cost',
					value: "{PlanCost}"
				}, {
					name: Util.resText("g_text_actual_cost_m"),
					value: "{ActualCost}"
				}, {
					name: Util.resText("g_text_eva_sched_var_s"),
					value: "{SchedVar}"
				}, {
					name: " ",
					value: 0
				}, {
					name: Util.resText("screen-PocPlan"),
					value: "{PlanPOC}"
				}, {
					name: Util.resText("screen-PocActual"),
					value: "{ActualPOC}"
				}, {
					name: Util.resText("g_text_eva_sched_var_s") + "%", //'Sched. Var. %',
					value: "{SchedVarPer}"
				}],
				data: {
					path: "/c18"
				}
			});

			var vizProperties = {

				plotArea: {
					dataLabel: {
						visible: true,
						style: {
							fontSize: "11px"
						},
						formatString: SHORTFLOAT_0
					},
					dataPointStyle: {
						rules: [{
							dataContext: {
								measureNames: " "
							},
							properties: {
								dataLabel: false
							}
						}]

					},
					primaryValuesColorPalette: ["#abd1f7", "#faee70", "#6da5de", "#ffffff"],
					secondaryValuesColorPalette: ["#edd1ff", "#bac2ff", "#baffe8"]
					// colorPalette: [c.clrEac, c.clrCtc]
				},
				categoryAxis: {
					visible: false,
					title: {
						visible: false
					}
				},
				valueAxis: {
					visible: true,
					title: {
						text: "Cost",
						visible: true
					}
				},
				valueAxis2: {
					visible: true,
					title: {
						text: "POC",
						visible: true
					}
				},
				legendGroup: {
					layout: {
						position: "bottom"
					}
				},
				legend: {
					visible: true,
					ignoreNoValue: true
				},
				title: {
					// text: "Past Cost Plan Accuracy: Actual vs Plan",
					visible: false,
				}

			};

			this.setValueAxis(vizProperties);

			var oFeeds = [];
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": [Util.resText("g_text_plan_costs"), Util.resText("g_text_actual_cost_m"), Util.resText("g_text_eva_sched_var_s"), " "]
			}));
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis2",
				"type": "Measure",
				"values": [Util.resText("screen-PocPlan"), Util.resText("screen-PocActual"), Util.resText("g_text_eva_sched_var_s") + "%"]
			}));
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "categoryAxis",
				"type": "Dimension",
				"values": ["Name"]
			}));

			this.initGraph(oModel, oDataset, oVizFrame, oFeeds, vizProperties, sChartType);

		},

		draw19: function (oModel, sChartType, oVizFrame) {

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Name",
					value: "{Name}"
				}],

				measures: [{
					name: "Value",
					value: "{Value}"
				}],

				data: {
					path: "/c19"
				}
			});
			// Format.numericFormatter(ChartFormatter.getInstance());
			// var formatPattern = ChartFormatter.DefaultPattern;

			//      4.Set Viz properties
			var vizProperties = {
				title: {
					text: "EAC",
					visible: false,
					style: {
						fontSize: "14px"
					}
				},
				plotArea: {},
				general: {
					layout: {
						paddingBottom: "0",
						paddingTop: "12"
					}
				},
				dataLabel: {
					visible: true,
					distance: "5px",
					type: "value",
					formatString: this.formatPattern().SHORTFLOAT_MFD2
				},

				legendGroup: {
					layout: {
						position: "bottom"
					},
				}
			};

			this.setValueAxis(vizProperties);

			var oFeeds = [];
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "size",
				"type": "Measure",
				"values": ["Value"]
			}));
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "color",
				"type": "Dimension",
				"values": ["Name"]
			}));

			this.initGraph(oModel, oDataset, oVizFrame, oFeeds, vizProperties, sChartType);

		},

		draw20: function (oModel, sChartType, oVizFrame, oDataPointStype) {
			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Name",
					value: "{Name}"
				}],
				measures: [{
					name: "Value",
					value: "{Value}"
				},],
				data: {
					path: "/c20"
				}
			});

			var dataPointStyle = {
				rules: [{
					dataContext: {
						Name: "CurrentBudget"
					},
					properties: {
						color: c.clrCurBudget,
					},
					displayName: Util.resText("g_text_current_budget_s") //"Cur.Budget"
				}, {
					dataContext: {
						Name: "Eac"
					},
					properties: {
						color: c.clrEac,
					},
					displayName: Util.resText("g_text_eac_s") //"EAC"
				}, {
					dataContext: {
						Name: "Ctc"
					},
					properties: {
						color: c.clrCtc,
					},
					displayName: Util.resText("g_text_ctc_s") //"CTC"
				}, {
					dataContext: {
						Name: "CostActual"
					},
					properties: {
						color: c.clrActCost,
					},
					displayName: Util.resText("g_text_actual_cost_s") //"Act.Cost"
				}, {
					dataContext: {
						Name: "Commitments"
					},
					properties: {
						color: c.clrCommitments,
					},
					displayName: Util.resText("g_text_commitments_m") //"Commitments"
				}, {
					dataContext: {
						Name: "ActualRevenue"
					},
					properties: {
						color: c.clrActRevenue,
					},
					displayName: Util.resText("g_text_actual_revenue_s") //"Act.Rev."
				}, {
					dataContext: {
						Name: "PlanRevenue"
					},
					properties: {
						color: c.clrPlanRevenue,
					},
					displayName: Util.resText("g_text_plan_revenue_s") //"Plan.Reven"
				}]
			};

			var vizProperties = {

				plotArea: {
					colorPalette: palColor,
					gap: {
						barSpacing: 0.2,
						groupSpacing: 0.2,
						innerGroupSpacing: 0,
					},
					dataPointSize: {
						max: 96,
						min: 5
					},
					dataLabel: {
						visible: true,
						formatString: SHORTFLOAT_0,
						style: {
							fontSize: "12px"
						}
					},
					dataPointStyle: oDataPointStype ? oDataPointStype : dataPointStyle
				},
				categoryAxis: {
					visible: true,
					title: {
						visible: false
					}
				},
				legendGroup: {
					layout: {
						position: "right"
					}
				},
				legend: {
					visible: true
				},
				title: {
					text: "KPI Overall",
					visible: false,
					style: {
						fontSize: "12px"
					}
				}

			};

			this.setValueAxis(vizProperties);

			var oFeeds = [];
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": ["Value"]
			}));
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "categoryAxis",
				"type": "Dimension",
				"values": ["Name"]
			}));
			// oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
			// 	'uid': "color",
			// 	'type': "Dimension",
			// 	'values': ["Name"]
			// }));

			this.initGraph(oModel, oDataset, oVizFrame, oFeeds, vizProperties, sChartType);

		},

		draw21: function (oModel, sChartType, oVizFrame) {

			var setMeasure = [{
				name: "Value",
				value: "{Value}"
			}];

			var setDimentions = [{
				name: "series",
				value: "{series}"
			}, {
				name: "Name",
				value: "{Name}"
			}];

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: setDimentions,
				measures: setMeasure,
				data: {
					path: "/c21"
				}
			});

			var vizProperties = {

				plotArea: {
					dataLabel: {
						visible: true,
						formatString: SHORTFLOAT_0
					},
					// colorPalette: [c.clrCtc, c.clrCommitments, c.clrActCost],
					dataPointSize: {
						min: 5
					}
				},
				legendGroup: {
					layout: {
						position: "right"
					}
				},
				categoryAxis: {
					visible: false,
					title: {
						visible: false
					}
				}
			};

			this.setValueAxis(vizProperties);

			var feedValue = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": ["Value"]
			}),
				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["series"]
				}),
				feedColor = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "color",
					"type": "Dimension",
					"values": ["Name"]
				});

			var oPopover = new sap.viz.ui5.controls.Popover({});
			oPopover.connect(oVizFrame.getVizUid());

			this.getToolTip(oVizFrame, "STANDARDPERCENT_MFD2");

			// var oModel = new sap.ui.model.json.JSONModel();
			// oModel.setData(dataSet);
			oVizFrame.setVizType(sChartType);
			oVizFrame.setModel(oModel);
			oVizFrame.setDataset(oDataset);
			oVizFrame.setVizProperties(vizProperties);
			// oVizFrame.setVizScales(vizScales);

			oVizFrame.destroyFeeds();
			oVizFrame.addFeed(feedValue);
			oVizFrame.addFeed(feedCategory);
			oVizFrame.addFeed(feedColor);

		},

		draw21_portal_periodview: function (oModel, sChartType, oVizFrame, sDiamention) {

			var oDimentions = [{
				name: "Period",
				value: "{PeriodName}"
			}];

			var oMeasures = [{
				name: "CurrentBudget",
				value: "{ path: 'CurrentBudget', formater: '.formatFloat'}"
			}, {
				name: "Ctc",
				value: "{ path: 'Ctc', formater: '.formatFloat'}"
			}];

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: oDimentions,
				measures: oMeasures,
				data: {
					path: "/graph"
				}
			});

			var vizProperties = {

				timeAxis: {
					levels: ["year", "month"],
					title: {
						visible: false
					},
					label: {
						showFirstLastDataOnly: true
					}
				},

				plotArea: {
					dataLabel: {
						visible: false,
						position: "Outside",
						formatString: SHORTFLOAT_0,
						hideWhenOverlap: false
					},
					isSmoothed: true,
					colorPalette: palColor,
					dataPointSize: {
						max: 96,
						min: 8
					}
				},
				title: {
					visible: false
				},
				general: {
					background: {
						color: "#f9fdff"
					},
					layout: {
						paddingBottom: 0,
						paddingTop: 0
					}
				},
				legendGroup: {
					layout: {
						position: "right"
					}
				},
				categoryAxis: {
					visible: true,
					title: {
						visible: false
					},
					label: {
						style: {
							fontSize: "10px"
						}
					}
				},
				valueAxis2: {
					visible: true,
					title: {
						visible: false
					}
				},
			};

			this.setValueAxis(vizProperties, true);

			var oFeeds = [];
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": ["CurrentBudget", "Ctc"]
			}));
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "categoryAxis",
				"type": "Dimension",
				"values": ["Period"]
			}));

			this.initGraph(oModel, oDataset, oVizFrame, oFeeds, vizProperties, sChartType, sDiamention ? sDiamention : "Period");

		},

		draw21_gantt_periodview: function ({ oDataset, oFeeds, oModel, chartType, dataPointStyle, colorPalette, oVizFrame }) {

			var vizProperties = {
				timeAxis: {
					levels: ["year", "month"],
					title: {
						visible: false
					},
					label: {
						showFirstLastDataOnly: true
					}
				},
				plotArea: {
					dataLabel: {
						visible: false,
						position: "Outside",
						formatString: SHORTFLOAT_0,
						hideWhenOverlap: false
					},
					isSmoothed: true,
					colorPalette,
					dataPointSize: {
						max: 96,
						min: 8
					},
					dataPointStyle
				},
				title: {
					visible: false
				},
				general: {
					background: {
						color: "#f9fdff"
					},
					layout: {
						paddingBottom: 0,
						paddingTop: 0
					}
				},
				legendGroup: {
					layout: {
						position: "right"
					}
				},
				categoryAxis: {
					visible: true,
					title: {
						visible: false
					},
					label: {
						style: {
							fontSize: "10px"
						}
					}
				},
				valueAxis2: {
					visible: true,
					title: {
						visible: false
					}
				},
			};

			this.setValueAxis(vizProperties, true);
			this.initGraph(oModel, oDataset, oVizFrame, oFeeds, vizProperties, chartType, "Period");
		},


		draw21combination_timeseries: function (oModel, sChartType, oVizFrame) {

			var oDimentions = [{
				name: "Period",
				value: "{PeriodName}"
			}];

			var oMeasures = [{
				name: "CurrentBudget",
				value: "{ path: 'CurrentBudget', formater: '.formatFloat'}"
			}, {
				name: "Ctc",
				value: "{ path: 'Ctc', formater: '.formatFloat'}"
			}];

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: oDimentions,
				measures: oMeasures,
				data: {
					path: "/graph"
				}
			});

			var vizProperties = {

				timeAxis: {
					levels: ["year", "month"],
					title: {
						visible: false
					},
					label: {
						showFirstLastDataOnly: true
					}
				},

				plotArea: {
					dataLabel: {
						visible: false,
						position: "Outside",
						formatString: SHORTFLOAT_0,
						hideWhenOverlap: false
					},
					line: {
						isSmoothed: true,
						marker: {
							shape: "triangleDown",
							size: "10"
						}

					},
					isSmoothed: true,
					colorPalette: palColor,
					// isFixedDataPointSize: true,
					dataPointSize: {
						max: 96,
						min: 4
					},
					dataShape: {
						primaryAxis: ["bar", "bar", "bar", "bar", "bar", "line"]
					}
				},
				title: {
					visible: false
				},
				general: {
					background: {
						color: "#f9fdff"
					},
					layout: {
						paddingBottom: 0,
						paddingTop: 0
					}
				},
				legendGroup: {
					layout: {
						position: "right"
					}
				},
				categoryAxis: {
					visible: true,
					title: {
						visible: false
					},
					label: {
						style: {
							fontSize: "10px"
						}
					}
				},
				valueAxis2: {
					visible: true,
					title: {
						visible: false
					}
				},
			};

			this.setValueAxis(vizProperties, true);

			var oFeeds = [];
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": ["CurrentBudget", "Ctc"]
			}));
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "categoryAxis",
				"type": "Dimension",
				"values": ["Period"]
			}));

			this.initGraph(oModel, oDataset, oVizFrame, oFeeds, vizProperties, sChartType, "Period");

		},

		draw21a_timeseries: function (oModel, sChartType, oVizFrame) {

			var oDimentions = [{
				name: "Period",
				value: "{date}",
				dataType: "date"
			}];

			var oMeasures = [{
				name: "CurrentBudget",
				value: "{ path: 'CurrentBudget', formater: '.formatFloat'}"
			}];

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: oDimentions,
				measures: oMeasures,
				data: {
					path: "/graph"
				}
			});

			var vizProperties = {

				timeAxis: {
					levels: ["year", "month"],
					title: {
						visible: false
					},
					levelConfig: {
						month: {
							formatString: "MMM {{YYYY}}"
						}
					}
					// label: {
					// 	showFirstLastDataOnly: true
					// }
				},

				plotArea: {
					dataLabel: {
						visible: false,
						position: "Outside",
						formatString: SHORTFLOAT_0,
						hideWhenOverlap: false
					},
					line: {
						isSmoothed: true
					},
					isSmoothed: true,
					colorPalette: palColor,
					dataPointSize: {
						max: 96,
						min: 10,
					},
					gap: {
						barSpacing: 2,
						groupSpacing: 2,
						innerGroupSpacing: 0
					}
				},
				title: {
					visible: false
				},
				general: {
					background: {
						color: "#f9fdff"
					},
					layout: {
						paddingBottom: 0,
						paddingTop: 0
					}
				},
				legendGroup: {
					layout: {
						position: "right"
					}
				},
				categoryAxis: {
					visible: true,
					title: {
						visible: false
					},
					label: {
						style: {
							fontSize: "10px"
						}
					}
				}
			};

			this.setValueAxis(vizProperties);

			var oFeeds = [];
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": ["CurrentBudget"]
			}));
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "timeAxis",
				"type": "Dimension",
				"values": ["Period"]
			}));

			this.initGraph(oModel, oDataset, oVizFrame, oFeeds, vizProperties, sChartType, "Period");

		},

		draw22Pie: function (oModel, sChartType, oVizFrame) {

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Name",
					value: "{Name}"
				}],

				measures: [{
					name: "Value",
					value: "{Value}"
				}],

				data: {
					path: "/pie"
				}
			});

			var vizProperties = {
				plotArea: {
					colorPalette: palColor,
				},
				title: {
					visible: true
				},
				general: {
					layout: {
						padding: 0,
						paddingTop: 5,
						isFixedPadding: true
					}
				},
				dataLabel: {
					visible: true,
					// formatString: SHORTFLOAT_0
				},
				legendGroup: {
					layout: {
						position: "right",
						width: "50%"
					}
				}
			};

			this.setValueAxis(vizProperties);

			var feedSize = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "size",
				"type": "Measure",
				"values": ["Value"]
			}),
				feedColor = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "color",
					"type": "Dimension",
					"values": ["Name"]
				});

			oVizFrame.setDataset(oDataset);
			oVizFrame.setModel(oModel);

			var oPopover = new sap.viz.ui5.controls.Popover({});
			oPopover.connect(oVizFrame.getVizUid());

			this.getToolTip(oVizFrame);

			oVizFrame.setVizType(sChartType);

			oVizFrame.setVizProperties(vizProperties);

			oVizFrame.destroyFeeds();
			oVizFrame.addFeed(feedSize);
			oVizFrame.addFeed(feedColor);

		},

		draw23DualLine: function (oModel, sChartType, oVizFrame) {

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Period",
					value: "{PeriodName}"
				}],
				measures: [{
					name: Util.resText("g_text_poc_plan_m"), //'Plan POC,%',
					value: "{ path: 'PlanAggrC', formater: '.formatFloat'}"
				}, {
					name: Util.resText("g_text_poc_calc_l"), //'Calculated POC,%',
					value: "{ path: 'CalcAggrC', formater: '.formatFloat'}"
				}, {
					name: Util.resText("g_text_poc_act_l"), //'Actual POC,%',
					value: "{ path: 'ActAggrC', formater: '.formatFloat'}"
				}, {
					name: Util.resText("g_text_acwp_m"), //'ACWP',
					value: "{ path: 'AcwpC', formater: '.formatFloat'}"
				}],
				data: {
					path: "/c23"
				}
			});

			var oPopover = new sap.viz.ui5.controls.Popover({});
			oPopover.connect(oVizFrame.getVizUid());

			this.selectEvent(oVizFrame, oModel, "Period");

			var vizProperties = {

				plotArea: {
					dataLabel: {
						visible: false,
						position: "outsideFirst",
						formatString: SHORTFLOAT_0,
						hideWhenOverlap: false
					},
					line: {
						isSmoothed: true
					},
					dataShape: {
						primaryAxis: ["line", "line", "line", "bar"],
						secondaryAxis: ["bar", "bar", "bar"]
					},
					primaryValuesColorPalette: palColor,
					secondaryValuesColorPalette: ["#e6d4fa"],
					dataPointSize: {
						max: 96,
						min: 8,
					},
					isSmoothed: true
				},
				title: {
					text: "",
					visible: false
				},

				legendGroup: {
					layout: {
						position: "right"
					}
				},
				categoryAxis: {
					// layout: {
					// 	autoHeight: 10,
					// 	height: 0.2
					// },	
					visible: true,
					title: {
						visible: false
					}
				},
				valueAxis2: {
					visible: true,
					title: {
						visible: false
					}
				},
			};

			this.setValueAxis(vizProperties, true);

			var oFeeds = [];
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": [Util.resText("g_text_poc_plan_m"), Util.resText("g_text_poc_calc_l"), Util.resText("g_text_poc_act_l")]
			}));

			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis2",
				"type": "Measure",
				"values": [Util.resText("g_text_acwp_m")]
			}));
			oFeeds.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "categoryAxis",
				"type": "Dimension",
				"values": ["Period"]
			}));

			this.initGraph(oModel, oDataset, oVizFrame, oFeeds, vizProperties, sChartType);
		},

		initGraph: function (oModel, oDataset, oVizFrame, oFeeds, oProperties, sChartType, selectName) {

			if (selectName) { this.selectEvent(oVizFrame, oModel, selectName); }

			var oPopover = new sap.viz.ui5.controls.Popover({});
			oPopover.connect(oVizFrame.getVizUid());

			this.getToolTip(oVizFrame);

			oVizFrame.setVizType(sChartType);
			oVizFrame.setModel(oModel);
			oVizFrame.setDataset(oDataset);
			oVizFrame.setVizProperties(oProperties);

			oVizFrame.destroyFeeds();
			oFeeds.forEach(function (feed) {
				oVizFrame.addFeed(feed);
			}.bind(this));
		},

		setChart_01: function (oData, vizId, bRevenue, that) {
			var budgetDificit;

			var txtUnderBudget = this.text("027") + " ";
			var txtOverBudget = this.text("028") + " ";
			var txtOverRun = this.text("013") + " ";

			if (parseFloat(oData.CurrentBudget) !== 0) {
				budgetDificit = parseFloat((parseFloat(oData.CurrentBudget) - parseFloat(oData.Eac)) / parseFloat(oData.CurrentBudget) * 100)
					.toFixed(2);
				// budgetOverrun = parseFloat(100 * (parseFloat(oData.CurrentBudget) / parseFloat(oData.OriginalEstimate)) - 100).toFixed(2);	
			}

			this.draw_01(that,
				sap.ui.getCore().byId(vizId).getId(),
				100 - budgetDificit,
				budgetDificit > 0 ? txtUnderBudget + this.numberLocal(budgetDificit, 2) + "%" :
					budgetDificit < 0 ? txtOverBudget + this.numberLocal((-1 * budgetDificit), 2) + "%" :
						txtOverRun + " 0%");

		},
		setChart_02: function (oData, vizId, bRevenue, that) {

			that._oModel.setProperty("/c02", oData);

			that.byId("idBudgetKpi").setText(this.numberLocal(+oData.CurrentBudget / +oData.OriginalBudget * 100 - 100, 2));
			that.byId("idEacKpi").setText(this.numberLocal(+oData.Eac / +oData.OriginalBudget * 100 - 100, 2));

			that.byId("deltaTileEac").removeStyleClass("colorPositive");
			that.byId("deltaTileEac").removeStyleClass("colorNegative");
			that.byId("deltaTileBudget").removeStyleClass("colorPositive");
			that.byId("deltaTileBudget").removeStyleClass("colorNegative");

			if (+oData.Eac > +oData.OriginalBudget) {
				that._oModel.oData.data["deltaEacColor"] = "Error";
				that._oModel.oData.data["deltaEacIconColor"] = "Negative";
				that._oModel.oData.data["deltaEacIcon"] = "sap-icon://megamenu";
				that.byId("deltaTileEac").addStyleClass("colorNegative");
			} else {
				that._oModel.oData.data["deltaEacColor"] = "Good";
				that._oModel.oData.data["deltaEacIconColor"] = "Positive";
				if (+oData.Eac === +oData.OriginalBudget) { that._oModel.oData.data["deltaEacIcon"] = "sap-icon://less"; }
				else {
					that._oModel.oData.data["deltaEacIcon"] = "sap-icon://megamenu";
					that.byId("deltaTileEac").addStyleClass("colorPositive");
				}
			}
			if (+oData.CurrentBudget > +oData.OriginalBudget) {
				that._oModel.oData.data["deltaBudgetColor"] = "Neutral";
				that._oModel.oData.data["deltaBudgetIconColor"] = "Neutral";
				that._oModel.oData.data["deltaBudgetIcon"] = "sap-icon://megamenu";
				that.byId("deltaTileBudget").addStyleClass("colorNegative");
			} else {
				that._oModel.oData.data["deltaBudgetColor"] = "Neutral";
				that._oModel.oData.data["deltaBudgetIconColor"] = "Neutral";
				if (+oData.CurrentBudget === +oData.OriginalBudget) { that._oModel.oData.data["deltaBudgetIcon"] = "sap-icon://less"; }
				else {
					that._oModel.oData.data["deltaBudgetIcon"] = "sap-icon://megamenu";
					that.byId("deltaTileBudget").addStyleClass("colorPositive");
				}
			}
		},
		setChart_03: function (oData, vizId, bRevenue, that) {

			var properties = {};

			var change = function (eac, eacPrev) {
				if (+eacPrev === 0) { return 0; }
				else { parseFloat((parseFloat(eac) / parseFloat(eacPrev)) * 100 - 100).toFixed(1); }
			};

			// change(oData.Eac,oData.EacPrevMonth);

			that._oModel.setProperty("/c03", [{
				"Name": "Series1",
				"EAC": oData.Eac,
				"EACPrev": oData.EacPrevMonth,
				"Change": change(oData.Eac, oData.EacPrevMonth)
			}]);

			properties = {
				plotArea: {
					dataPointStyle: {
						rules: [{
							dataContext: {
								"EAC": "*"
							},
							properties: {
								color: c.clrEac
							},
							displayName: this.text("g_text_eac_s")
						}, {
							dataContext: {
								"EACPrev": "*"
							},
							properties: {
								color: "#d7e7a5",
								pattern: "diagonalLightStripe"
							},
							displayName: this.text("g_text_eac_prev_per")
						}, {
							dataContext: {
								"Change": "*"
							},
							properties: {
								color: parseFloat((parseFloat(oData.Eac) / parseFloat(oData.EacPrevMonth)) * 100 - 100) > 0 ? c.clrError : c.clrGood
							},
							displayName: this.text("S14")
						}]
					},
				}
			};
			sap.ui.getCore().byId(vizId).vizUpdate({
				"properties": properties
			});

		},
		setChart_04: function (oData, vizId, bRevenue, that) {
			var properties = {};

			// measures: [{
			// 		name: this.text('g_text_bcws_m'),
			// 		value: "{Bcws}"
			// 	}, {
			// 		name: this.text('g_text_bcwp_m'),
			// 		value: "{Bcwp}"
			// 	}, {
			// 		name: this.text('g_text_eva_sched_var_s'),
			// 		value: "{Sched.Var}"

			// screen-Bcwp: "BCWP"
			// screen-Bcws: "BCWS"

			const value = this.numberLocal(parseFloat(parseFloat(100 * (parseFloat(oData.Bcwp) / parseFloat(oData.Bcws)) - 100)), 1);
			properties = {
				title: {
					text: this.text("G04") + " " + value +
						"%",
					visible: true,
					style: {
						fontSize: "12px"
					}
				},
				plotArea: {
					dataPointStyle: {
						rules: [{
							dataContext: {
								[this.text("g_text_bcws_m")]: "*"
							},
							properties: {
								color: "#89d2ff"
							},
							displayName: this.text("screen-Bcws")
						}, {
							dataContext: {
								[this.text("g_text_bcwp_m")]: "*"
							},
							properties: {
								color: "#fff399"
							},
							displayName: this.text("screen-Bcwp")
						}, {
							dataContext: {
								[this.text("g_text_eva_sched_var_s")]: "*"
							},
							properties: {
								color: parseFloat(parseFloat(oData.Bcwp) - parseFloat(oData.Bcws)) > 0 ? c.clrGood : c.clrError
							},
							displayName: this.text("g_text_eva_sched_var_s")
						}]
					},
				}
			};

			sap.ui.getCore().byId(vizId).vizUpdate({
				"properties": properties
			});

			that._oModel.setProperty("/c04", [{
				"Name": "KPI",
				[this.text("g_text_bcws_m")]: oData.Bcws,
				[this.text("g_text_bcwp_m")]: oData.Bcwp,
				[this.text("g_text_eva_sched_var_s")]: parseFloat(oData.Bcwp) - parseFloat(oData.Bcws)
			}]);
		},
		setChart_05: function (oData, vizId, bRevenue, that) {

			var cData = [];
			// Eac Data
			cData.push({
				"Name": "Ctc",
				"series": "EAC",
				"Value": +oData.Ctc
			});
			cData.push({
				"Name": "Commitments",
				"series": "EAC",
				"Value": +oData.CommitmentsMe
			});
			cData.push({
				"Name": "Actual",
				"series": "EAC",
				"Value": +oData.ActualCostMe
			});
			that._oModel.setProperty("/c05", cData);

			var sEAC = +oData.ActualCostMe + +oData.CommitmentsMe + +oData.Ctc;

			var properties = {
				plotArea: {
					dataPointStyle: {
						rules: [{
							dataContext: {
								Name: "Actual"
							},
							properties: {
								color: c.clrActCost
							},
							displayName: "Actual: " + this.numberLocal(oData.ActualCostMe)
						}, {
							dataContext: {
								Name: "Commitments"
							},
							properties: {
								color: c.clrCommitments
							},
							displayName: "Commitments: " + this.numberLocal(oData.CommitmentsMe)
						}, {
							dataContext: {
								Name: "Ctc"
							},
							properties: {
								color: c.clrCtc
							},
							displayName: "Ctc: " + this.numberLocal(oData.Ctc)
						}]
					},
				},
				title: {
					text: "EAC: " + this.numberLocal(sEAC),
					visible: true,
					style: {
						fontSize: "12px"
					}
				},
				valueAxis: {
					visible: false
				}
			};
			sap.ui.getCore().byId(vizId).vizUpdate({
				"properties": properties
			});
		},
		setChart_06: function (oData, vizId, bRevenue, that) {

			var cData = [];
			cData.push({
				Name: "PO Completed",
				Value: oData.TotalPoValue
			});

			cData.push({
				Name: "PO Commitments",
				Value: oData.CommitmentsMe
			});

			cData.push({
				Name: "Not Commited",
				Value: oData.NotCommittedCosts
			});

			that._oModel.setProperty("/c06", cData);
		},
		setChart_07: function (oData, vizId, bRevenue, that) {
			var cData = [];

			cData.push({
				"Name": "Plan",
				"Value": oData.PlnCostUptoPlanPeriod,
				// "Value": oData.PlanCostPrevPer
				// "Value": oData.PlnCostUptoPlanPeriod,
			});
			cData.push({
				"Name": "Actual",
				"Value": oData.ActCostUptoPlanPeriod,
				// "Value": oData.ActCostPrevPer
				// "Actual": oData.ActCostPrevPer,
			});
			that._oModel.setProperty("/c07", cData);

		},
		setChart_08: function (oData, vizId, bRevenue, that) {
			var cData = [];

			cData.push({
				"Name": "Plan",
				"Value": oData.PlanCostPrevPer
			});
			cData.push({
				"Name": "Actual",
				"Value": oData.ActCostPrevPer
			});
			that._oModel.setProperty("/c08", cData);
		},
		setChart_09: function (oData, vizId, bRevenue, that) {

			var cData = [];
			if (bRevenue) {

				cData.push({
					name: this.text("T82"), //'Original',
					value: oData.ProfitOrigPerc,
					delta: oData.ProfitOrigPerc,
				});
				cData.push({
					name: this.text("T84"), //'Prev.Period',
					value: oData.ProfitPrevPeriodPerc,
					delta: oData.ProfitPrevPeriodPerc,
					label: this.numberLocal(+oData.ProfitPrevPeriodPerc - +oData.ProfitOrigPerc, 1)
				});
				cData.push({
					name: this.text("T83"), //'Current Period',
					value: oData.ProfitCurrentPerc,
					delta: oData.ProfitCurrentPerc,
					label: this.numberLocal(+oData.ProfitCurrentPerc - +oData.ProfitPrevPeriodPerc, 1)
				});
			} else {
				cData.push({
					name: this.text("g_text_original_estimate_"), //'Original Estimate',
					value: oData.OriginalBudget,
					delta: oData.OriginalBudget,
				});
				cData.push({
					name: this.text("g_text_current_budget_m"), //'Current Budget',
					value: oData.CurrentBudget,
					delta: oData.CurrentBudget,
					label: this.numberLocal((parseFloat(oData.CurrentBudget) / parseFloat(oData.OriginalBudget)) * 100 - 100, 1)
				});
			}
			that._oModel.setProperty("/c09", cData);

		},
		setChart_10: function (oData, vizId, bRevenue, that) {
			var cData = [];
			cData.push({
				"Name": "Series1",
				"orgBudget": oData.CurrentBudget,
				"curBudget": oData.OriginalBudget,
				"Change": this.numberLocal((parseFloat(oData.CurrentBudget) / parseFloat(oData.OriginalBudget)) * 100 - 100, 1)
			});
			that._oModel.setProperty("/c10", cData);
		},
		setChart_11: function (oData, vizId, bRevenue, that) {

			var properties = {};

			var filteredData = oData.KPIPeriod.results.reduce(function (acc, row) {
				if (+row.CurrentBudget !== 0 || +row.FinalTotalCost !== 0 || +row.Revenue !== 0) { acc.push(row); }
				return acc;
			}, []);
			that._oModel.setProperty("/c11", filteredData);
			var feedValue1 = [],
				feedValue2 = [],
				plotArea = {},
				feeds = [];

			// this.text('g_text_eac_m'), this.text('g_text_current_budget_m'), this.text('g_text_plan_revenue_m')

			if (!bRevenue) {
				feedValue1 = [this.text("g_text_eac_m"), this.text("g_text_current_budget_m")];
				feedValue2 = ["Est.At Compl. Cum", "Current Budget Cum"];
				plotArea = {
					dataShape: {
						primaryAxis: ["bar", "bar", "line", "line"]
					},
					colorPalette: [c.clrEac, c.clrCurBudget],
				};

			} else {
				feedValue1 = [this.text("g_text_eac_m"), this.text("g_text_current_budget_m"), this.text("g_text_plan_revenue_m")];
				feedValue2 = ["Est.At Compl. Cum", "Current Budget Cum", "Plan Revenue Cum"];
				plotArea = {
					dataShape: {
						primaryAxis: ["bar", "bar", "bar", "line"]
					},
					colorPalette: [c.clrEac, c.clrCurBudget, c.clrPlanRevenue],
				};
			}

			var feedValue = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": feedValue1
			}),
				feedValue1 = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "valueAxis",
					"type": "Measure",
					"values": feedValue2
				}),
				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["Period"]
				});

			feeds = [feedValue, feedValue1, feedCategory];

			properties = {
				plotArea: plotArea,
			};

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Period",
					value: "{PeriodName}"
				}],
				measures: [{
					name: this.text("g_text_eac_m"),
					value: "{ path: 'FinalTotalCost', formater: '.formatFloat'}"
				}, {
					name: this.text("g_text_current_budget_m"), //'Current Budget',
					value: "{ path: 'CurrentBudget', formater: '.formatFloat'}"
				}, {
					name: this.text("g_text_plan_revenue_m"), //'Plan Revenue',
					value: "{ path: 'CurrentRevenue', formater: '.formatFloat'}"
				}, {
					name: "Est.At Compl. Cum",
					value: "{ path: 'EacCum', formater: '.formatFloat'}"
				}, {
					name: "Current Budget Cum",
					value: "{ path: 'CurrentBudgetCum', formater: '.formatFloat'}"
				}, {
					name: "Plan Revenue Cum",
					value: "{ path: 'CurrentRevenueCum', formater: '.formatFloat'}"
				}],
				data: {
					path: "/c11"
				}
			});

			sap.ui.getCore().byId(vizId).vizUpdate({
				data: oDataset,
				properties: properties,
				feeds: feeds
			});
		},
		setChart_12: function (oData, vizId, bRevenue, that) {

			var cData = [];
			for (var i = 0; i < oData.KPIPeriod.results.length; i++) {
				oData.KPIPeriod.results[i][Util.resText("T79")] = +oData.KPIPeriod.results[i].CashIn - +oData.KPIPeriod.results[i].CashOut;
				cData.push(oData.KPIPeriod.results[i]);
			}
			that._oModel.setProperty("/c12", cData);

			var plotArea = {
				dataShape: {
					primaryAxis: bRevenue ? ["bar", "bar", "bar", "line"] : ["bar", "line"]
				},
				colorPalette: bRevenue ? [c.clrCashInDark, c.clrCashOutLight, c.clrCashBal, c.clrCashInLight, c.clrCashOutLight] : [c.clrCashOutLight,
				c.clrCashOutDark
				]
			};
			var feedValue = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": bRevenue ? [Util.resText("g_text_cash_in"), Util.resText("g_text_cash_out"), Util.resText("T79"), Util.resText(
					"g_text_cash_in_cum"), Util.resText("g_text_cash_out_cum")] : [Util.resText("g_text_cash_out"), Util.resText(
						"g_text_cash_out_cum")]
			}),
				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["Period"]
				});

			var feeds = [feedValue, feedCategory];
			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Period",
					value: "{PeriodName}"
				}],
				measures: [{
					name: Util.resText("g_text_cash_in"),
					value: "{ path: 'CashIn', formater: '.formatFloat'}"
				}, {
					name: Util.resText("g_text_cash_out"),
					value: "{ path: 'CashOut', formater: '.formatFloat'}"
				}, {
					name: Util.resText("T79"),
					value: "{ path: 'Ballance', formater: '.deltaCalculate'}"
				}, {
					name: Util.resText("g_text_cash_in_cum"), //'Cash In Cum.',
					value: "{ path: 'CashInCum', formater: '.formatFloat'}"
				}, {
					name: Util.resText("g_text_cash_out_cum"), //'Cash Out Cum.',
					value: "{ path: 'CashOutCum', formater: '.formatFloat'}"
				}],
				data: {
					path: "/c12"
				}
			});

			sap.ui.getCore().byId(vizId).vizUpdate({
				data: oDataset,
				properties: {
					plotArea: plotArea
				},
				feeds: feeds
			});

		},
		setChart_13: function (oData, vizId, bRevenue, that) {

			var oFeedValue, oPrimaryAxis;

			var cData = [];

			for (var i = 0; i < oData.KPIPeriod.results.length; i++) {
				oData.KPIPeriod.results[i][Util.resText("T79")] = +oData.KPIPeriod.results[i].CashIn - +oData.KPIPeriod.results[i].CashOut;
				cData.push(oData.KPIPeriod.results[i]);
			}
			that._oModel.setProperty("/c13", cData);

			var properties = {};
			var feedValue = [],
				feedValue2 = [],
				plotArea = {},
				feeds = [];

			if (!bRevenue) {
				feedValue = ["Estim.At Compl", Util.resText("g_text_cash_out"), "EacCum", Util.resText("g_text_cash_out_cum")];
				plotArea = {
					dataShape: {
						primaryAxis: ["bar", "bar", "line"]
					},
					colorPalette: [c.clrEac, c.clrCashOutLight, c.clrEac, c.clrCashOutLight]
				};
			} else {
				feedValue = ["Estim.At Compl", "Plan Revenue", Util.resText("g_text_cash_in"), Util.resText("g_text_cash_out"), Util.resText("T79"),
					"EacCum", "Plan Revenue Cum",
					Util.resText("g_text_cash_in_cum"), Util.resText("g_text_cash_out_cum")
				];
				plotArea = {
					dataShape: {
						primaryAxis: ["bar", "bar", "bar", "line"]
					},
					colorPalette: [c.clrEac, c.clrPlanRevenue, c.clrCashInLight, c.clrCashOutLight, c.clrCashBal]
				};
			}

			var feedValue = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": feedValue
			}),

				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["Period"]
				});

			feeds = [feedValue, feedCategory];

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({

				dimensions: [{
					name: "Period",
					value: "{PeriodName}"
				}],
				measures: [{
					name: Util.resText("g_text_cash_in"),
					value: "{ path: 'CashIn', formater: '.formatFloat'}"
				}, {
					name: Util.resText("g_text_cash_out"),
					value: "{ path: 'CashOut', formater: '.formatFloat'}"
				}, {
					name: Util.resText("T79"),
					value: "{ path: 'Ballance', formater: '.deltaCalculate'}"
				}, {
					name: "Cash In Cum.",
					value: "{ path: 'CashInCum', formater: '.formatFloat'}"
				}, {
					name: "Cash Out Cum.",
					value: "{ path: 'CashOutCum', formater: '.formatFloat'}"
				}, {
					name: "Estim.At Compl",
					value: "{ path: 'FinalTotalCost', formater: '.formatFloat'}"
				}, {
					name: "EacCum",
					value: "{ path: 'FinalTotalCostCum', formater: '.formatFloat'}"
				}, {
					name: "Plan Revenue",
					value: "{ path: 'CurrentRevenue', formater: '.formatFloat'}"
				}, {
					name: "Plan Revenue Cum",
					value: "{ path: 'CurrentRevenueCum', formater: '.formatFloat'}"
				}],
				data: {
					path: "/c13"
				}
			});

			properties = {
				plotArea: plotArea,
			};

			sap.ui.getCore().byId(vizId).vizUpdate({
				data: oDataset,
				properties: properties,
				feeds: feeds
			});
		},
		setChart_14: function (oData, vizId, bRevenue, that) {

			// that._oModel.oData["c14"] = oData.KPIPeriod.results;
			that._oModel.setProperty("/c14", oData.KPIPeriod.results);

			// var oDataset = new sap.viz.ui5.data.FlattenedDataset({

			// 	dimensions: [{
			// 		name: 'Period',
			// 		value: "{PeriodName}"
			// 	}],
			// 	measures: [{
			// 		name: 'BCWS',
			// 		value: "{ path: 'Bcws', formater: '.formatFloat'}"
			// 	}, {
			// 		name: 'BCWP',
			// 		value: "{ path: 'Bcwp', formater: '.formatFloat'}"
			// 	}, {
			// 		name: 'Sched.Var',
			// 		value: "{ path: 'SchedVariance', formater: '.formatFloat'}"
			// 	}, {
			// 		name: 'BCWS Cum',
			// 		value: "{ path: 'BcwsCum', formater: '.formatFloat'}"
			// 	}, {
			// 		name: 'BCWP Cum',
			// 		value: "{ path: 'BcwpCum', formater: '.formatFloat'}"
			// 	}, {
			// 		name: 'Sched.Var Cum',
			// 		value: "{ path: 'SchedVarianceCum', formater: '.formatFloat'}"
			// 	}],
			// 	data: {
			// 		path: "/c14"
			// 	}
			// });

			// sap.ui.getCore().byId(vizId).vizUpdate({
			// 	data: oDataset,
			// });

		},
		setChart_15: function (oData, vizId, bRevenue, that) {
			var cData = [];

			cData.push({
				"Name": Util.resText("T84"),
				"Value": oData.BudgetPrevPeriod,
			});
			cData.push({
				"Name": Util.resText("T83"),
				"Value": oData.CurrentBudget,
			});

			that._oModel.setProperty("/c15", cData);
		},
		setChart_16: function (oData, vizId, bRevenue, that) {
			var cData = [];

			cData.push({
				"Name": Util.resText("T84"),
				"Value": oData.EacPrevMonth,
			});
			cData.push({
				"Name": Util.resText("T83"),
				"Value": oData.Eac,
			});
			that._oModel.setProperty("/c16", cData);
		},
		setChart_17: function (oData, vizId, bRevenue, that) {

			var cData = [];

			cData.push({
				Name: Util.resText("T84"),
				ActualCost: oData.ActCostPrevPer,
				PlanCost: oData.PlanCostPrevPer,
				Difference: parseFloat((((+oData.PlanCostPrevPer - +oData.ActCostPrevPer) / +oData.PlanCostPrevPer) * 100)).toFixed(0)
			});

			cData.push({
				Name: Util.resText("T83"),
				ActualCost: oData.ActCostUptoPlanPeriod,
				PlanCost: oData.PlnCostUptoPlanPeriod,
				Difference: parseFloat((((+oData.PlnCostUptoPlanPeriod - +oData.ActCostUptoPlanPeriod) / +oData.PlnCostUptoPlanPeriod) * 100)).toFixed(
					0)
			});
			that._oModel.setProperty("/c17", cData);

			var properties = {};

			properties = {
				plotArea: {
					dataPointStyle: {
						rules: [{
							dataContext: {
								"ActualCost": "*"
							},
							properties: {
								color: c.clrCtc
							},
							displayName: Util.resText("g_text_actual_cost_m")
						}, {
							dataContext: {
								"PlanCost": "*"
							},
							properties: {
								color: "#42c0ff"
							},
							displayName: "Plan Cost"
						}, {
							dataContext: {
								"Difference": "*",
							},
							properties: {
								color: "#e890db"
							},
							displayName: "Difference %"
						}]
					},
				}
			};

			sap.ui.getCore().byId(vizId).vizUpdate({
				"properties": properties
			});

		},
		setChart_18: function (oData, vizId, bRevenue, that) {

			var cData = [];

			cData.push({
				"Name": "Costs",
				"PlanCost": oData.CurrentBudgetCum,
				"ActualCost": oData.ActualCostCum,
				"SchedVar": oData.Bcwp - oData.Bcws,
				"PlanPOC": oData.PocPlan,
				"ActualPOC": oData.PocActual,
				"SchedVarPer": oData.Bcws === 0 ? "0" : ((oData.Bcwp - oData.Bcws) / oData.Bcws) * 100.
			});
			that._oModel.setProperty("/c18", cData);
		},
		setChart_19: function (oData, vizId, bRevenue, that) {
			var pieColor = [];
			var cData = [];

			cData.push({
				Name: Util.resText("g_text_eac_s"), //"EAC",
				Value: parseFloat(oData.Eac).toFixed(0)
			});

			if (!bRevenue) {
				cData.push({
					Name: Util.metaText.call(that, "CurrentBudget"),
					Value: parseFloat(oData.CurrentBudget).toFixed(0)
				});
				pieColor = [c.clrEac, c.clrCurBudget];

			} else {
				cData.push({
					Name: "Revenue",
					Value: parseFloat(oData.RevenuePlanToPeriod).toFixed(0)
				});
				pieColor = [c.clrEac, c.clrPlanRevenue];

			}
			that._oModel.setProperty("/c19", cData);

			var properties = {
				plotArea: {
					colorPalette: pieColor
				}
			};
			sap.ui.getCore().byId(vizId).vizUpdate({
				"properties": properties
			});
		},
		setChart_20: function (oData, vizId, bRevenue, that) {
			var cData = [];

			cData.push({
				"Name": "CurrentBudget",
				"Value": oData.CurrentBudget,
			});

			cData.push({
				"Name": "Eac",
				"Value": oData.Eac,
			});

			cData.push({
				"Name": "Ctc",
				"Value": oData.Ctc,
			});

			cData.push({
				"Name": "CostActual",
				"Value": oData.ActualCost,
			});

			cData.push({
				"Name": "Commitments",
				"Value": oData.CommitmentsMe,
			});

			cData.push({
				"Name": "ActualRevenue",
				"Value": oData.ActualRevenue,
			});

			cData.push({
				"Name": "PlanRevenue",
				"Value": oData.RevenuePlanToPeriod,
			});

			that._oModel.setProperty("/c20", cData);
		},

		setChart_21: function (oData, vizId, that) {

			var oFormat = sap.ui.core.format.NumberFormat.getFloatInstance({
				groupingEnabled: true,
				groupingSeparator: ",",
				minFractionDigits: 0,
				maxFractionDigits: 0,
				preserveDecimals: false
			});

			var properties = {};
			var cData = [];
			// Eac Data
			cData.push({
				"Name": this.text("graphOpenCommitment"),
				"series": "PO",
				"Value": oData.OpenCommit
			});
			cData.push({
				"Name": this.text("graphTotalActual"),
				"series": "PO",
				"Value": oData.Actual
			});

			that._oModel.setProperty("/c21", cData);

			// var sEAC = +oData.ActualCostMe + +oData.CommitmentsMe + +oData.Ctc;
			properties = {
				plotArea: {
					dataPointStyle: {
						rules: [{
							dataContext: {
								Name: this.text("graphOpenCommitment")
							},
							properties: {
								color: c.clrOpenCommitment
							},
							displayName: this.text("graphOpenCommitment") + ": " + this.numberLocal(oData.OpenCommit)
						}, {
							dataContext: {
								Name: this.text("graphTotalActual")
							},
							properties: {
								color: c.clrCtc
							},
							displayName: this.text("graphTotalActual") + ": " + this.numberLocal(oData.Actual)
						}]
					},
				},
				title: {
					visible: false
				}
			};
			that.byId(vizId).vizUpdate({
				"properties": properties
			});
		},

		setChart_21so: function (oData, vizId, that) {
			const cData = [];
			const toInvoiceLabel = Util.getLabelFromMetadata.call(that, "ToInvoice", "NOVECO.UI5_PMWB_SRV.SO_KPI");
			const invoicedLabel = Util.getLabelFromMetadata.call(that, "Invoiced", "NOVECO.UI5_PMWB_SRV.SO_KPI");

			cData.push({
				"Name": toInvoiceLabel,
				"series": "PO",
				"Value": oData.ToInvoice
			});
			cData.push({
				"Name": invoicedLabel,
				"series": "PO",
				"Value": oData.Invoiced
			});

			that._oModel.setProperty("/c21", cData);

			const properties = {
				plotArea: {
					dataPointStyle: {
						rules: [{
							dataContext: {
								Name: toInvoiceLabel
							},
							properties: {
								color: c.clrInvoiced
							},
							displayName: toInvoiceLabel + ": " + this.numberLocal(oData.ToInvoice)
						}, {
							dataContext: {
								Name: invoicedLabel
							},
							properties: {
								color: c.clrEac
							},
							displayName: invoicedLabel + ": " + this.numberLocal(oData.Invoiced)
						}]
					},
				},
				title: {
					visible: false
				}
			};
			that.byId(vizId).vizUpdate({
				"properties": properties
			});
		},

		setChart_22Pie: function (oVizFrame, sDataPath, sTitle, sDimValue, sMeasValue) {

			var oDimentions = [];
			oDimentions.push({
				name: "Name",
				value: sDimValue ? sDimValue : "{Name}"
			});

			var oMeasures = [];
			oMeasures.push({
				name: "Value",
				value: sMeasValue ? sMeasValue : "{Value}"
			});

			var oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: oDimentions,
				measures: oMeasures,
				data: {
					path: "/" + sDataPath
				}
			});

			var oProperties = {
				title: {
					visible: sTitle ? true : false,
					text: sTitle,
					style: {
						fontSize: "14px"
					}
				},
			};

			oVizFrame.vizUpdate({
				data: oDataset,
				properties: oProperties
			});
		},
		charRule: function (oMeasures) {
			var rule = {
				dataContext: {
					measureNames: "*",
				},
				properties: {
					dataLabel: true
				}
			};
			var rules = [];
			oMeasures.forEach(function (val) {
				var deepClone = JSON.parse(JSON.stringify(rule));
				rule.dataContext.measureNames = val;
				rules.push(rule);
			}.bind(this));

			return rules;

		},
	};
});