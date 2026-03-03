sap.ui.define(["sap/gantt/library"], function (e) {
    "use strict";
    const a = e.config.TimeUnit;
    const t = {
        OneDay: {
            innerInterval: {
                unit: a.day,
                span: 1,
                range: 32
            },
            largeInterval: {
                unit: a.week,
                span: 1,
                pattern: "'week' w of yyyy (MMMM)"
            },
            smallInterval: {
                unit: a.day,
                span: 1,
                pattern: "dd "
            }
        },
        TwoWeek: {
            innerInterval: {
                unit: a.week,
                span: 1,
                range: 56
            },
            largeInterval: {
                unit: a.month,
                span: 1,
                format: "yyMMMM"
            },
            smallInterval: {
                unit: a.week,
                span: 1,
                pattern: "'W-'w"
            }
        },
        OneMonth: {
            innerInterval: {
                unit: a.week,
                span: 1,
                range: 32
            },
            largeInterval: {
                unit: a.month,
                span: 6,
                format: "yyyyMMMM"
            },
            smallInterval: {
                unit: a.month,
                span: 1,
                pattern: "MMMM"
            }
        },
        TwoMonth: {
            innerInterval: {
                unit: a.day,
                span: 30,
                range: 48
            },
            largeInterval: {
                unit: a.month,
                span: 3,
                format: "yyyyQ"
            },
            smallInterval: {
                unit: a.month,
                span: 1,
                pattern: "MMM"
            }
        },
        OneYear: {
            innerInterval: {
                unit: a.day,
                span: 90,
                range: 48
            },
            largeInterval: {
                unit: a.year,
                span: 1,
                format: "yyyy"
            },
            smallInterval: {
                unit: a.month,
                span: 3,
                pattern: "QQQ"
            }
        }
    };
    return {
        treeIcon: function (e) {
            let a;
            switch (e) {
                case "PD":
                case "@EC@": a = "sap-icon://extra/PD";
                    break;
                case "PR":
                case "@ED@": a = "sap-icon://up";
                    break;
                case "PL": a = "sap-icon://activity-2";
                    break;
                case "NP":
                case "@EE@": a = "sap-icon://extra/NP";
                    break;
                case "NV":
                case "@EF@": a = "sap-icon://extra/NV";
                    break;
                case "NE": a = "sap-icon://extra/NE";
                    break;
                case "OR": a = "sap-icon://extra/service-task";
                    break;
                case "WC":
                case "WC_CAP": a = "sap-icon://extra/capacity";
                    break;
                case "WCH": a = "sap-icon://tree";
                    break;
                case "USR": a = "sap-icon://customer";
                    break;
                case "WRK": a = "sap-icon://factory";
                    break;
                case "PER":
                case "00":
                case "@BM@": a = "sap-icon://employee";
                    break;
                case "ACT": a = "sap-icon://person-placeholder";
                    break;
                case "ML": a = "sap-icon://extra/icon-main-milestone";
                    break;
                case "SYM": a = "sap-icon://process";
                    break;
                case "@01@": a = "sap-icon://sys-enter-2";
                    break;
                case "@AG@":
                case "@5B@": a = "sap-icon://color-fill";
                    break;
                case "@02@": a = "sap-icon://sys-cancel-2";
                    break;
                default: a = "sap-icon://document-text"
            }
            return a
        },
        treeIconColor: function (e) {
            switch (e) {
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
                    return "#788DA1"
            }
        },
        statIcon: function (e) {
            if (! e) {
                return {icon: null, color: null}
            }
            switch (e.slice(0, 3)) {
                case "@01":
                    return {icon: "sap-icon://sys-enter-2", color: "#007a25"};
                case "@02":
                    return {icon: "sap-icon://sys-cancel-2", color: "#b00"};
                case "@08":
                case "@5B":
                    return {icon: "sap-icon://circle-task-2", color: "#007a25"};
                case "@09":
                case "@5D":
                    return {icon: "sap-icon://circle-task-2", color: "#f9a429"};
                case "@0A":
                case "@5C":
                    return {icon: "sap-icon://circle-task-2", color: "#b00"};
                case "@AG":
                    return {icon: "sap-icon://color-fill", color: "#b00"};
                case "@1B":
                    return {icon: "sap-icon://alert", color: "#940000"};
                case "@8Q":
                    return {icon: "sap-icon://sys-help-2", color: "#007a25"};
                default:
                    return {icon: null, color: null}
            }
        },
        nodeTypes: function (e) {
            switch (e) {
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
                    return null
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
                ganttOverAllocated: "#ffb0b0"
            }
        },
        graphColors: e => {
            const a = {
                clrCashInLight: "#64c740",
                clrCashInDark: "#64c740",
                clrCashOutLight: "#ff8f8f",
                clrCashOutDark: "#ff5454",
                clrCashBal: "#ffec63",
                clrCurBudget: "#7EA8DE",
                clrEac: "#C6DE7F",
                clrInvoiced: "#dff0af",
                clrCtc: "#FFE570",
                clrOpenCommitment: "#fff5c9",
                clrPastPlanCosts: "#84c4b1",
                clrActCost: "#C4B3EC",
                clrCommitments: "#A9CCC5",
                clrActRevenue: "#C7AC89",
                clrPlanRevenue: "#DC8ABC",
                clrShdVariation: "#de7e7e",
                clrError: "#ff7f80",
                clrWarning: "#ffd968",
                clrGood: "#7ecc93"
            };
            const t = sap.ui.require("com/noveco/pmwb/utils/Util");
            switch (e) {
                case t.resText("g_text_current_budget_m"):
                    return a.clrCurBudget;
                case t.resText("g_text_eac_m"):
                    return a.clrEac;
                case t.resText("g_text_ctc_m"):
                    return a.clrCtc;
                case t.resText("g_text_actual_cost_m"):
                    return a.clrActCost;
                case t.resText("g_text_commitments_m"):
                    return a.clrCommitments;
                case t.resText("g_text_actual_revenue_m"):
                    return a.clrActRevenue;
                case t.resText("g_text_plan_revenue_m"):
                    return a.clrPlanRevenue;
                case t.resText("g_text_cash_in"):
                    return a.clrCashInLight;
                case t.resText("g_text_cash_out"):
                    return a.clrCashOutLight;
                case t.resText("g_text_past_plan_costs"):
                    return a.clrPastPlanCosts
            }
            return ""
        },
        persoHandle: function (e) {
            const a = {
                tabId: e
            };
            switch (e) {
                case "idTreeTable": a.metaData = "NOVECO.UI5_PMWB_SRV.ProjectNode";
                    a.colPath = "columns";
                    a.handle = "PRJT";
                    break;
                case "idHistoryTable": a.tabId = this.getView().getId() + "--idHistoryTable";
                    a.metaData = "NOVECO.UI5_PMWB_SRV.ForecastHistory";
                    a.colPath = "historyColumns";
                    a.handle = "HIST";
                    break;
                case "idTableForecast": a.metaData = "NOVECO.UI5_PMWB_SRV.Forecast";
                    a.colPath = "columns";
                    a.handle = "CELM";
                    break;
                case "idTablePO": a.metaData = "NOVECO.UI5_PMWB_SRV.Commitments";
                    a.colPath = "columns_po";
                    a.handle = "PO01";
                    break;
                case "idCommentsTable": a.metaData = "NOVECO.UI5_PMWB_SRV.ForecastComments";
                    a.colPath = "columns_comm";
                    a.handle = "CMNT";
                    break;
                case "idTableLineItems": a.metaData = "NOVECO.UI5_PMWB_SRV.LineItems";
                    a.colPath = "columns";
                    a.handle = "FCAS";
                    break;
                case "idTableLineItemsPer": a.metaData = "NOVECO.UI5_PMWB_SRV.LineItemsByPer";
                    a.colPath = "columns";
                    a.handle = "FPER";
                    break;
                case "idTableValueCategory": a.metaData = "NOVECO.UI5_PMWB_SRV.ValueCategory";
                    a.colPath = "columns";
                    a.handle = "VAL1";
                    break;
                case "idVariationsTable": a.metaData = "NOVECO.UI5_PMWB_SRV.Variations";
                    a.colPath = "columns";
                    a.handle = "VARI";
                    break;
                case "idRiskTable": a.metaData = "NOVECO.UI5_PMWB_SRV.Risk";
                    a.colPath = "col";
                    a.handle = "RSKL";
                    break;
                case "idDetailForecast": a.metaData = "NOVECO.UI5_PMWB_SRV.DetailedForecast";
                    a.colPath = "col";
                    a.handle = "DET_";
                    break;
                default:
                    return null
            }
            return a
        },
        zoomStrategy: function () {
            return t
        },
        getExpandModel: function () {
            return [
                {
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
                }
            ]
        },
        getDateFormat: function (e) {
            const a = [
                "dd.MM.yyyy",
                "MM/dd/yyyy",
                "MM-dd-yyyy",
                "yyyy.MM.dd",
                "yyyy/MM/dd",
                "yyyy-MM-dd"
            ];
            return a[e - 1] ? a[e - 1] : a[0]
        }
    }
});
// # sourceMappingURL=constParam.js.map
