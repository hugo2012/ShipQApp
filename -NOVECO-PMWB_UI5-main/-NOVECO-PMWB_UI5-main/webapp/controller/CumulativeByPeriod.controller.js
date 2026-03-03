sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "com/noveco/pmwb/utils/Util",
    "com/noveco/pmwb/utils/Charts",
    "com/noveco/pmwb/utils/chartExpendButton",
    "sap/ui/core/Fragment",
    "com/noveco/pmwb/utils/jsonDynTable"
], function (e, t, i, s, o, r) {
    "use strict";
    return e.extend("com.noveco.pmwb.controller.CumulativeByPeriod", {
        onInit: function () {
            sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
            sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
            sap.ui.getCore().getEventBus().subscribe("ProjectReset", "Open", this.onOpenNew, this);
            sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);
            this._oModel = new sap.ui.model.json.JSONModel;
            this._uiModel = this.getOwnerComponent().getModel("headerModel");
            this.getView().setModel(this._uiModel, "header");
            i.draw21_portal_periodview(this._oModel, "column", this.getView().byId("idCumPeriodViewChart"));
            s.initExpandButton("idPerViewCumChartPanel", "htmlControl", "idPerViewCumChartContainer", this);
            const e = this.getView();
            e.setModel(this._oModel)
        },
        onExit: function () {
            sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
            sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
            sap.ui.getCore().getEventBus().unsubscribe("ProjectReset", "Open", this.onOpenNew, this);
            sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this)
        },
        onKeyFigures: function () {
            const e = this.byId("idKeyFig");
            if (!this._oPopover) {
                o.load({id: "idOpenFragmentCum", name: "com.noveco.pmwb.view.f.kpiKeyFigures", controller: this}).then(function (t) {
                    this._oPopover = t;
                    this.getView().addDependent(this._oPopover);
                    this._oPopover.setModel(this._oModel);
                    this._oPopover.openBy(e)
                }.bind(this))
            } else {
                this._oPopover.openBy(e)
            }
        },
        closeKeyPopup: function () {
            if (this._oPopover) {
                this._oPopover.close()
            }
        },
        onReset: function () {
            const e = [];
            t.resetModel(this._oModel, e)
        },
        initKeyFigures: function () {
            const e = this.getOwnerComponent().getModel("mainModel");
            e.callFunction("/getKpiKeyFig", {
                method: "GET",
                urlParameters: {
                    type: "CUMPERVIEW_KF"
                },
                success: function (e, t) {
                    this._oModel.setProperty("/kpi_params", e.results)
                }.bind(this)
            })
        },
        onOpenNew: function () {
            this.byId("idReportType").setSelectedKey(t.resText("C12"));
            this.byId("idPeriod").setSelectedKey(t.resText("C04"));
            this.initKeyFigures()
        },
        onTreeRowSelected: function (e, i, s) {
            if (! s || ! t.navigationCheck("TAB_CUMUL_BY_PER")) {
                return
            }
            this.fillTable()
        },
        onIconTabBarSelect: function (e, i, s) {
            if (! s || ! t.navigationCheck("TAB_CUMUL_BY_PER")) {
                return
            }
            t.setGlobalVar("T1-ACTIVETAB", "TAB_CUMUL_BY_PER", this.getOwnerComponent().getModel("mainModel"));
            this.fillTable()
        },
        onSelectionChange: function (e) {
            const i = e.getSource().data("FieldName");
            switch (i) {
                case "GV_PERIOD_FROM_329":
                case "GV_PERIOD_TO_329": t.setGlobalVar("GV_PERIOD_LIMITS_SET", "X", null);
                    break;
                default: t.setGlobalVar("GV_PERIOD_LIMITS_SET", " ", null)
            }
            t.setGlobalVar(i, e.getSource().getSelectedKey(), null, this.fillTable.bind(this));
            this.byId("idCumPeriodViewTable").removeStyleClass("totalRows");
            if (this.byId("idReportType").getSelectedKey() === t.resText("C13")) {
                this.byId("idCumPeriodViewTable").addStyleClass("totalRows")
            }
        },
        onChartViewButton: function (e) {
            if (e.getParameter("pressed")) {
                this.byId("idPVChartSplitter").setSize("50%")
            } else {
                this.byId("idPVChartSplitter").setSize("0%")
            }
        },
        setFilter: function (e) {
            if (e) {
                this.saveParameters()
            }
            this.closeKeyPopup()
        },
        saveParameters: function () {
            const e = this._oModel.getProperty("/kpi_params");
            if (! e) {
                return
            }
            const t = this.getOwnerComponent().getModel("mainModel");
            t.callFunction("/setKpiKeyFig", {
                method: "GET",
                urlParameters: {
                    type: "CUMPERVIEW_KF",
                    value: JSON.stringify(e)
                },
                success: function (e, t) {
                    this.fillTable()
                }.bind(this)
            })
        },
        fetchHeader: function () {
            const e = this.getOwnerComponent().getModel("mainModel");
            const t = [];
            t.push(new sap.ui.model.Filter("ActiveTab", sap.ui.model.FilterOperator.EQ, "PeriodViewCum"));
            e.callFunction("/actionPerview", {
                method: "GET",
                urlParameters: {
                    Action: "GET_CUM_PER_HEADER",
                    Value: ""
                },
                success: function (e, t) {
                    this._oModel.setProperty("/ui", e.perviewAction)
                }.bind(this),
                error: function (e) {}
            });
            e.read("/DropDownsSet", {
                filters: t,
                success: function (e) {
                    this._oModel.setProperty("/DDSet", e.results)
                }.bind(this)
            })
        },
        fillTable: function () {
            const e = [];
            e.push({field: t.resText("g_text_cash_out_cum"), negColor: "red", posColor: "red"});
            e.push({field: t.resText("g_text_cash_out"), negColor: "red", posColor: "red"});
            e.push({field: t.resText("g_text_cash_in_cum"), negColor: "red", posColor: "green"});
            e.push({field: t.resText("g_text_cash_in"), negColor: "red", posColor: "green"});
            e.push({
                field: t.resText("T79"),
                negColor: "black",
                posColor: "black",
                bkgNegColor: "pink",
                bkgPosColor: "darkseagreen"
            });
            let i = this._oModel.getProperty("/kpi_params").reduce((e, t) => e.push(t.kpi_name) ? e : e, []);
            if (this.byId("idReportType").getSelectedKey() !== t.resText("C12")) {
                i = i.concat(...[
                    t.resText("g_text_cash_in"),
                    t.resText("g_text_cash_out"),
                    t.resText("T79"),
                    t.resText("g_text_cash_in_cum"),
                    t.resText("g_text_cash_out_cum")
                ])
            }
            r.loadTable({
                type: "CUM_BY_PERIOD",
                feeds: i
            }, this.byId("idCumPeriodViewTable"), this, e).then(function (e) {
                this.fetchHeader();
                const t = e => {
                    const t = e ?. filter(e => e.field !== "kpi" && e.field.slice(0, 4) !== "per0").map(e => e.label);
                    if (t ?. length > 0) {
                        this.byId("idPerFrom").setSelectedKey(t[0]);
                        this.byId("idPeriodTo").setSelectedKey(t[t.length - 1])
                    }
                };
                t.call(this, e.tableCols);
                this.setGraph(e)
            }.bind(this))
        },
        graphParameters: function () {
            const e = {};
            switch (this.byId("idReportType").getSelectedKey()) {
                case t.resText("C12"): e.feedList = [
                        t.resText("g_text_current_budget_m"),
                        t.resText("g_text_eac_m"),
                        t.resText("g_text_ctc_m"),
                        t.resText("g_text_actual_cost_m"),
                        t.resText("g_text_commitments_m")
                    ];
                    if (t.revenueFound()) {
                        e.feedList = e.feedList.concat([t.resText("g_text_actual_revenue_m"), t.resText("g_text_plan_revenue_m")])
                    }
                    e.color = [
                        "#7EA8DE",
                        "#C6DE7F",
                        "#FFE570",
                        "#C4B3EC",
                        "#A9CCC5",
                        "#C7AC89",
                        "#DC8ABC"
                    ];
                    e.type = [
                        "bar",
                        "bar",
                        "bar",
                        "line",
                        "line",
                        "line",
                        "line"
                    ];
                    e.secFeedRequired = false;
                    this.getView().byId("idCumPeriodViewChart").setVizType("line");
                    break;
                case t.resText("C13"): e.feedList = [
                        t.resText("g_text_cash_in"),
                        t.resText("g_text_cash_out"),
                        t.resText("T79"),
                        t.resText("g_text_cash_in_cum"),
                        t.resText("g_text_cash_out_cum")
                    ];
                    e.color = [
                        "#64c740",
                        "#ff8f8f",
                        "#ffec63",
                        "#64c740",
                        "#ff8f8f"
                    ];
                    e.type = [
                        "bar",
                        "bar",
                        "bar",
                        "line",
                        "line"
                    ];
                    e.secFeedRequired = true;
                    this.getView().byId("idCumPeriodViewChart").setVizType("combination");
                    break;
                case t.resText("C18"): e.feedList = [
                        t.resText("g_text_cash_in"),
                        t.resText("g_text_cash_out"),
                        t.resText("T79"),
                        t.resText("g_text_cash_in_cum"),
                        t.resText("g_text_cash_out_cum"),
                        t.resText("g_text_eac_m")
                    ];
                    e.color = [
                        "#64c740",
                        "#ff8f8f",
                        "#ffec63",
                        "#64c740",
                        "#ff8f8f",
                        "#C6DE7F",
                        "#DC8ABC"
                    ];
                    e.type = [
                        "bar",
                        "bar",
                        "bar",
                        "bar",
                        "line",
                        "line",
                        "line",
                        "line"
                    ];
                    if (t.revenueFound()) {
                        e.feedList = e.feedList.concat(["Plan Revenue"])
                    }
                    e.secFeedRequired = true;
                    this.getView().byId("idCumPeriodViewChart").setVizType("combination");
                    break
            }
            const i = this._oModel.getProperty("/kpi_params");
            const s = [];
            e.feedList.forEach((e, t) => {
                if (i.find(t => ! t.chk_box && t.kpi_name === e)) {
                    s.push(t)
                }
            });
            for (let t = s.length - 1; t >= 0; t--) {
                e.feedList.splice(s[t], 1);
                e.color.splice(s[t], 1);
                e.type.splice(s[t], 1)
            }
            if (! t.revenueFound()) {
                [t.resText("g_text_cash_in"), t.resText("T79"), t.resText("g_text_cash_in_cum")].forEach(function (t) {
                    const i = e.feedList.indexOf(t);
                    if (i >= 0) {
                        e.feedList.splice(i, 1);
                        e.color.splice(i, 1);
                        e.type.splice(i, 1)
                    }
                })
            }
            return e
        },
        setGraph: function (e) {
            const s = this.graphParameters();
            const o = s.feedList;
            const r = s.type;
            const n = {};
            n.plotArea = {
                colorPalette: s.color,
                dataShape: {
                    primaryAxis: r
                },
                isSmoothed: true,
                dataPointStyle: {
                    rules: i.charRule(
                        [t.resText("g_text_current_budget_m")]
                    )
                }
            };
            const a = new sap.viz.ui5.controls.common.feeds.FeedItem({uid: "valueAxis", type: "Measure", values: o}),
                c = new sap.viz.ui5.controls.common.feeds.FeedItem({uid: "categoryAxis", type: "Dimension", values: ["Period"]});
            const l = [a, c];
            const d = new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [
                    {
                        name: "Period",
                        value: "{period}"
                    }
                ],
                measures: e.measuresList,
                data: {
                    path: "/c21"
                }
            });
            this.getView().byId("idCumPeriodViewChart").vizUpdate({feeds: l, properties: n, data: d});
            this._oModel.setProperty("/c21", e.chart_data)
        }
    })
});
// # sourceMappingURL=CumulativeByPeriod.controller.js.map
