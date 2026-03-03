sap.ui.define([
	"sap/gantt/library",
], function (GanttLibrary) {
	"use strict";
	const TimeUnit = GanttLibrary.config.TimeUnit;

	const _zoomStrategy = {
		"OneDay": {
			// innerInterval: {
			// 	unit: TimeUnit.day,
			// 	span: 1,
			// 	range: 60
			// },
			innerInterval: {
				unit: TimeUnit.day,
				span: 1,
				range: 32
			},

			largeInterval: {
				unit: TimeUnit.week,
				span: 1,
				pattern: "'week' w of yyyy (MMMM)"
			},
			smallInterval: {
				unit: TimeUnit.day,
				span: 1,
				pattern: "dd "
			}
		},
		"TwoWeek": {
			innerInterval: {
				unit: TimeUnit.week,
				span: 1,
				range: 56
			},

			// innerInterval: {
			// 	unit: TimeUnit.week,
			// 	span: 2,
			// 	range: 120
			// },
			largeInterval: {
				unit: TimeUnit.month,
				span: 1,
				format: "yyMMMM"
			},
			smallInterval: {
				unit: TimeUnit.week,
				span: 1,
				pattern: "'W-'w"
			}
		},
		"OneMonth": {
			innerInterval: {
				unit: TimeUnit.week,
				span: 1,
				range: 32
			},
			// innerInterval: {
			// 	unit: TimeUnit.month,
			// 	span: 1,
			// 	range: 90
			// },
			largeInterval: {
				unit: TimeUnit.month,
				span: 6,
				format: "yyyyMMMM"
			},
			smallInterval: {
				unit: TimeUnit.month,
				span: 1,
				pattern: "MMMM"
			}
		},
		"TwoMonth": {
			// innerInterval: {
			// 	unit: TimeUnit.month,
			// 	span: 1,
			// 	range: 60
			// },
			innerInterval: {
				unit: TimeUnit.day,
				span: 30,
				range: 48
			},
			largeInterval: {
				unit: TimeUnit.month,
				span: 3,
				format: "yyyyQ"
			},
			smallInterval: {
				unit: TimeUnit.month,
				span: 1,
				pattern: "MMM"
			}
		},

		"OneYear": {
			innerInterval: {
				unit: TimeUnit.day,
				span: 90,
				range: 48
			},
			// innerInterval: {
			// 	unit: TimeUnit.month,
			// 	span: 2,
			// 	range: 90
			// },
			largeInterval: {
				unit: TimeUnit.year,
				span: 1,
				format: "yyyy"
			},
			smallInterval: {
				unit: TimeUnit.month,
				span: 3,
				pattern: "QQQ"
			}
		}
	};

	return {

		treeIcon: function (v) {
			let icon;
			switch (v) {
				case "PD":
				case "@EC@":
					icon = "sap-icon://extra/PD";
					break;
				case "PR":
				case "@ED@":
					icon = "sap-icon://up";
					break;
				case "PL":
					icon = "sap-icon://activity-2";
					break;
				case "NP":
				case "@EE@":
					icon = "sap-icon://extra/NP";
					break;
				case "NV":
				case "@EF@":
					icon = "sap-icon://extra/NV";
					break;
				case "NE":
					icon = "sap-icon://extra/NE"; //'sap-icon://border';
					break;
				case "OR":
					icon = "sap-icon://extra/service-task";
					break;
				case "WC":
				case "WC_CAP":
					icon = "sap-icon://extra/capacity";
					break;
				case "WCH":
					icon = "sap-icon://tree";
					break;
				case "USR":
					icon = "sap-icon://customer";
					break;
				case "WRK":
					icon = "sap-icon://factory";
					break;
				case "PER":
				case "00":
				case "@BM@":
					icon = "sap-icon://employee";
					break;
				case "ACT": //resource name (generated)
					icon = "sap-icon://person-placeholder";
					break;
				case "ML":
					icon = "sap-icon://extra/icon-main-milestone";
					break;
				case "SYM":
					icon = "sap-icon://process";
					break;
				case "@01@":
					icon = "sap-icon://sys-enter-2";
					break;
				case "@AG@":
				case "@5B@":
					icon = "sap-icon://color-fill";
					break;
				case "@02@":
					icon = "sap-icon://sys-cancel-2";
					break;
				default:
					icon = "sap-icon://document-text";
			}
			return icon;
		},
		treeIconColor: function (v) {
			switch (v) {
				case "PD":
					return "#788DA1";
				case "PR":
					return "#ad7900";
				case "NP":
					return "#55824e";
				case "NV":
					return "#46a240";
				case "OR":
					return "#5db0ff";
				case "NE":
					return "#8bc288";
				case "PL":
					return "#debf45";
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
				case "@01@":
				case "@5B@":
					return "#007a25";
				case "@02@":
				case "@AG@":
					return "#b00";
				case "ML":
					return "#1a4e80";
				default:
					return "#788DA1";
			}
		},

		statIcon: function (iconCode) {
			if (!iconCode) {
				return {
					icon: null,
					color: null
				};
			}
			switch (iconCode.slice(0, 3)) {

				case "@01":
					return {
						icon: "sap-icon://sys-enter-2",
						color: "#007a25"
					};
				case "@02":
					return {
						icon: "sap-icon://sys-cancel-2",
						color: "#b00"
					};
				case "@08":
				case "@5B": //ok 
					return {
						icon: "sap-icon://circle-task-2",
						color: "#007a25"
					};
				case "@09":
				case "@5D": //warning
					return {
						icon: "sap-icon://circle-task-2",
						color: "#f9a429"
					};
				case "@0A":
				case "@5C": //fail
					return {
						icon: "sap-icon://circle-task-2",
						color: "#b00"
					};
				case "@AG":
					return {
						icon: "sap-icon://color-fill",
						color: "#b00"
					};
				case "@1B": //alert
					return {
						icon: "sap-icon://alert",
						color: "#940000"
					};
				case "@8Q":
					return {
						icon: "sap-icon://sys-help-2",
						color: "#007a25"
					};
				default:
					return {
						icon: null,
						color: null
					};
			}
		},

		nodeTypes: function (sType) {
			switch (sType) {
				case "PD":
					return "Project Definition";
				case "PR":
					return "WBS Element";
				case "NP":
					return "Network Header";
				case "NV":
					return "Network Activity";
				case "OR":
					return "Production Order";
				default:
					return null;
			}
		},

		colorModel: function () {
			return {
				normal: "#f7f7f7",
				edit: "#ffffff",
				fixed: "aliceblue",
				colorGroupSubTotal: "#eff4f9",
				colorGroupSubTotalDrk: "#d4e6f7",
				colorBorderHighlight: "#d4e6f7",
				colorFixedColumn: "aliceblue",
				colorToolBar: "#bfcfe2",
				colorToolBarBorder: "#475b6d",
				colorGreenIcon: "#6084bb",
				colorBlueIcon: "#6084bb",
				colorRedIcon: "#a57e7e",
				colorRedText: "#980000",
				colorRedText2: "#690202",
				colorBlueText2: "#0030b7",
				colorGreenText: "#006925",
				colorBgDarkGray: "#969696",
				colorLinkText: "#333333",
				colorBgLightGray: "#f7f7f7",
				colorTblGreyHdr: "#efefef",
				colorBgGray: "#dcd7d7",
				colorDeltaBlue: "#5cb4dc",
				colorDeltaGreen: "#C6DE7F",
				colorSubTotalRow: "#FFF3BD",
				colorSubTotalLevel2: "#fffae1",
				colorFixedBottomRow: "#FEE056",
				colorEditInput: "white",
				colorKPILabelHighlight: "#0056a2",
				colorCellNav: "#e4fffd",
				colorColumnTotal: "#efefef",
				ganttResGreen: "#96f2b8",
				ganttResBlue: "#84cff5",
				ganttResRed: "#ff6969",
				ganttWarning: "#ffbf00",
				ganttOverAllocated: "#ffb0b0" // light red
			};

		},

		graphColors: (keyFig) => {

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

			const Util = sap.ui.require("com/noveco/pmwb/utils/Util");

			switch (keyFig) {
				case Util.resText("g_text_current_budget_m"):
					return c.clrCurBudget;
				case Util.resText("g_text_eac_m"):
					return c.clrEac;
				case Util.resText("g_text_ctc_m"):
					return c.clrCtc;
				case Util.resText("g_text_actual_cost_m"):
					return c.clrActCost;
				case Util.resText("g_text_commitments_m"):
					return c.clrCommitments;
				case Util.resText("g_text_actual_revenue_m"):
					return c.clrActRevenue;
				case Util.resText("g_text_plan_revenue_m"):
					return c.clrPlanRevenue;
				case Util.resText("g_text_cash_in"):
					return c.clrCashInLight;
				case Util.resText("g_text_cash_out"):
					return c.clrCashOutLight;
				case Util.resText("g_text_past_plan_costs"):
					return c.clrPastPlanCosts;
			}
			return "";
		},

		persoHandle: function (id) {
			const param = {
				tabId: id
			};

			switch (id) {
				case "idTreeTable":
					param.metaData = "NOVECO.UI5_PMWB_SRV.ProjectNode";
					param.colPath = "columns";
					param.handle = "PRJT";
					break;
				case "idHistoryTable":
					param.tabId = this.getView().getId() + "--idHistoryTable";
					param.metaData = "NOVECO.UI5_PMWB_SRV.ForecastHistory";
					param.colPath = "historyColumns";
					param.handle = "HIST";
					break;
				case "idTableForecast":
					param.metaData = "NOVECO.UI5_PMWB_SRV.Forecast";
					param.colPath = "columns";
					param.handle = "CELM";
					break;
				case "idTablePO":
					param.metaData = "NOVECO.UI5_PMWB_SRV.Commitments";
					param.colPath = "columns_po";
					param.handle = "PO01";
					break;
				case "idCommentsTable":
					param.metaData = "NOVECO.UI5_PMWB_SRV.ForecastComments";
					param.colPath = "columns_comm";
					param.handle = "CMNT";
					break;
				case "idTableLineItems":
					param.metaData = "NOVECO.UI5_PMWB_SRV.LineItems";
					param.colPath = "columns";
					param.handle = "FCAS";
					break;
				case "idTableLineItemsPer":
					param.metaData = "NOVECO.UI5_PMWB_SRV.LineItemsByPer";
					param.colPath = "columns";
					param.handle = "FPER";
					break;
				case "idTableValueCategory":
					param.metaData = "NOVECO.UI5_PMWB_SRV.ValueCategory";
					param.colPath = "columns";
					param.handle = "VAL1";
					break;
				case "idVariationsTable":
					// case "idVariantWB":
					param.metaData = "NOVECO.UI5_PMWB_SRV.Variations";
					param.colPath = "columns";
					param.handle = "VARI";
					break;
				case "idRiskTable":
					param.metaData = "NOVECO.UI5_PMWB_SRV.Risk";
					param.colPath = "col";
					param.handle = "RSKL";
					break;
				case "idDetailForecast":
					param.metaData = "NOVECO.UI5_PMWB_SRV.DetailedForecast";
					param.colPath = "col";
					param.handle = "DET_";
					break;
				default:

					return null;
			}
			return param;
		},

		zoomStrategy: function () {
			return _zoomStrategy;
		},

		getExpandModel: function () {
			return [{
				scheme: "default",
				metadata: {
					rowSpan: 1,
					main: true,
					numberOfSubRows: 2,
					yAxis: [0]
				}

			}, {
				scheme: "utilization",
				metadata: {
					numberOfRows: 1,
					rowSpan: 2,
					yAxis: [33]
				}
			}];
		},

		getDateFormat: function (index) {
			// 1 dd.MM.yyyy (Gregorian Date)
			// 2 MM/dd/yyyy (Gregorian Date)
			// 3 MM-dd-yyyy (Gregorian Date)
			// 4 yyyy.MM.dd (Gregorian Date)
			// 5 yyyy/MM/dd (Gregorian Date)
			// 6 yyyy-MM-dd (Gregorian Date, ISO 8601)
			const aFormat = ["dd.MM.yyyy", "MM/dd/yyyy", "MM-dd-yyyy", "yyyy.MM.dd", "yyyy/MM/dd", "yyyy-MM-dd"];
			return aFormat[index - 1] ? aFormat[index - 1] : aFormat[0];
		}
	};
});