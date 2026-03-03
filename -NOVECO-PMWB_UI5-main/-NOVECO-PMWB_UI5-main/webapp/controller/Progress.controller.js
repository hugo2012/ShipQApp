sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/table/Column",
    "sap/ui/unified/Currency",
    "sap/m/Text",
    "sap/ui/model/type/String",
    "com/noveco/pmwb/utils/Charts",
    "com/noveco/pmwb/utils/Util",
    "com/noveco/pmwb/utils/chartExpendButton"
], function (e, t, s, a, i, o, r, n, l) {
    "use strict";
    return e.extend("com.noveco.pmwb.controller.Progress", {
        onInit: function () {
            sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
            sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
            sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);
            sap.ui.getCore().getEventBus().subscribe("resources", "init", this.resInit, this);
            const e = this.getView();
            const t = this.getOwnerComponent().getModel("mainModel");
            t.getMetaModel().loaded().then(function () {
                e.setModel(t.getMetaModel(), "meta")
            });
            e.setModel(t);
            this._uiModel = this.getOwnerComponent().getModel("headerModel");
            this.getView().setModel(this._uiModel, "header");
            this._oModel = new sap.ui.model.json.JSONModel;
            this._oModel.setData({poc: [], poc_past: []});
            this._alternative = false;
            this.byId("idProgressChartPanel2").attachBrowserEvent("dblclick", function (e) {
                if (!this._alternative) {
                    this._alternative = true
                } else {
                    this._alternative = false
                }
                this.byId("idPOCPast").destroyFeeds();
                const t = this.setFeeds();
                const s = {
                    plotArea: {
                        plotArea: {
                            dataPointStyle: {
                                rules: r.charRule(["BCWP"])
                            }
                        },
                        primaryValuesColorPalette: this._alternative ? ["#005694", "#940f00"] : [
                            "#005694", "#00940a"
                        ],
                        secondaryValuesColorPalette: ["#e6d4fa"]
                    }
                };
                this.byId("idPOCPast").vizUpdate({feeds: t, properties: s})
            }.bind(this))
        },
        resInit: function () {
            r.draw23DualLine(this._oModel, "dual_combination", this.getView().byId("idPOC"));
            r.draw23DualLine(this._oModel, "dual_combination", this.getView().byId("idPOCPast"));
            l.initExpandButton("idProgressChartPanel1", "htmlControl1", "idProgressChartContainer1", this);
            l.initExpandButton("idProgressChartPanel2", "htmlControl2", "idProgressChartContainer2", this)
        },
        onExit: function () {
            sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
            sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
            sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this);
            sap.ui.getCore().getEventBus().unsubscribe("resources", "init", this.resInit, this)
        },
        onReset: function () {
            const e = [];
            n.resetModel(this._oModel, e);
            this._oModel.refresh(false);
            this.byId("idProgressTable").unbindRows();
            this.byId("idProgressTable").unbindColumns()
        },
        setFeeds: function () {
            const e = [];
            e.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "valueAxis",
                type: "Measure",
                values: this._alternative ? ["BCWP", "ACWP"] : ["BCWP", "BCWS"]
            }));
            e.push(new sap.viz.ui5.controls.common.feeds.FeedItem({
                uid: "valueAxis2",
                type: "Measure",
                values: this._alternative ? ["Cost Variance"] : ["Sched.Var"]
            }));
            e.push(new sap.viz.ui5.controls.common.feeds.FeedItem({uid: "categoryAxis", type: "Dimension", values: ["Period"]}));
            return e
        },
        onTreeRowSelected: function (e, t, s) {
            if (! s || ! n.navigationCheck("TAB_PROJ_PROGRESS")) {
                return
            }
            this.fillTable()
        },
        onToolBarBtnPressed: function (e) {
            const t = e.getParameter("pressed");
            const s = e.getSource().data().Action;
            let a,
                i;
            if (s === "LEFT") {
                i = t;
                a = ! i
            } else {
                a = t;
                i = ! a
            }
            this.byId("idLeft").setPressed(i);
            this.byId("idRight").setPressed(a);
            this.fillTable()
        },
        onIconTabBarSelect: function (e, t, s) {
            if (! s || ! n.navigationCheck("TAB_PROJ_PROGRESS")) {
                return
            }
            n.setGlobalVar("T1-ACTIVETAB", "TAB_PROJ_PROGRESS", this.getOwnerComponent().getModel("mainModel"));
            this.fillTable()
        },
        setGraphsProperties: function () {
            const e = {
                plotArea: {
                    dataShape: {
                        primaryAxis: ["line", "line", "bar"]
                    },
                    plotArea: {
                        dataPointStyle: {
                            rules: r.charRule(["BCWP"])
                        }
                    },
                    primaryValuesColorPalette: this._alternative ? ["#005694", "#940f00"] : [
                        "#005694", "#00940a"
                    ],
                    secondaryValuesColorPalette: ["#e6d4fa"]
                }
            };
            const t = [
                {
                    name: "BCWS",
                    value: "{ path: 'BcwsC', formater: '.formatFloat'}"
                },
                {
                    name: "BCWP",
                    value: "{ path: 'BcwpC', formater: '.formatFloat'}"
                },
                {
                    name: "ACWP",
                    value: "{ path: 'AcwpC', formater: '.formatFloat'}"
                },
                {
                    name: "Sched.Var",
                    value: "{ path: 'SchedVarianceCum', formater: '.formatFloat'}"
                }, {
                    name: "Cost Variance",
                    value: "{ path: 'CostVariance', formater: '.formatFloat'}"
                }
            ];
            const s = new sap.viz.ui5.data.FlattenedDataset({
                measures: t,
                dimensions: [
                    {
                        name: "Period",
                        value: "{PeriodName}"
                    }
                ],
                data: {
                    path: "/c23"
                }
            });
            const a = this.setFeeds();
            this.byId("idPOCPast").vizUpdate({feeds: a, data: s, properties: e})
        },
        fillTable: function () {
            this._oModel.setData({poc: [], poc_past: []});
            Promise.all([
                this.functionCall("alv_data", "ALV"),
                this.functionCall("graph_data", "GRAPH", () => {
                    const e = new Date;
                    function t(t) {
                        const s = t.reduce(function (t, s, a) {
                                const i = e => {
                                    if (+ s[e] === 0 && a > 0) {
                                        delete s[e]
                                    }
                                };
                                Object.keys(s).forEach(e => {
                                    if (e === "PlanAggrC" || e === "ActAggrC" || e === "CalcAggrC") {
                                        s[e] = parseFloat(s[e]).toFixed(2)
                                    } else if (e === "BcwsC" || e === "BcwsC" || e === "BcwpC" || e === "AcwpC" || e === "SchedVarianceCum") {
                                        s[e] = parseFloat(s[e]).toFixed(0)
                                    }
                                });
                                i("AcwpC");
                                i("PlanAggrC");
                                i("CalcAggrC");
                                i("ActAggrC");
                                s.BcwpCum = s.BcwpC;
                                s.BcwsCum = s.BcwsC;
                                if (+ s.Buper<=+e.toISOString().substring(0, 7).replace("-", "")){s.SchedVariance=(+s.Bcwp-+s.Bcws).toString();s.SchedVarianceCum=(+s.BcwpC-+s.BcwsC).toString();s.CostVariance=(+s.Bcwp-+s.Acwp).toString();i("BcwpCum");i("BcwsCum")}t.push(s);return t}, []);return s}this._oModel.setProperty("/c23", t(this._oModel.oData.graph_data));const s={"Plan POC, %":"PlanAggrC", "Actual POC, %":"ActAggrC", "Calculated POC, %":"CalcAggrC", BCWS:"BcwsC", BCWP:"BcwpC", ACWP:"AcwpC", "Schedule Var.":"SchedVarianceCum"};const a={columnName:"PeriodName", columnId:"Buper"};this._oModel.setProperty("/alv_data", t(this._oModel.oData.alv_data));const i={dynTable:this.byId("idProgressTable"), myarray:this._oModel.oData.alv_data, kpiColumns:a, kpiParameters:s, vShowSumRow:false, vShowSumCol:false, vFractionDigits:2, hideZero:true};n.dynTable(i);this.setGraphsProperties();n.setBusyTabPanel(false)})]).then(e=> {
                                    e.forEach(e => {
                                        if (e) {
                                            e()
                                        }
                                    })
                                }) 
                                
                            }, functionCall : function (e, t, s) {
                                const a = this.getOwnerComponent().getModel("mainModel");
                                return new Promise(function (i, o) {
                                    a.callFunction("/getProgress", {
                                        method: "GET",
                                        urlParameters: {
                                            type: t,
                                            option: this.byId("idRight").getPressed()
                                        },
                                        success: function (t, a) {
                                            this._oModel.setProperty("/" + e, t.results);
                                            i(s)
                                        }.bind(this)
                                    })
                                }.bind(this))
                            }, columnFactory : function (e, t) {
                                const a = t.getProperty("name");
                                const o = t.getProperty("type");
                                const r = t.getProperty("sap:semantics");
                                const l = t.getProperty("sap:visible") !== "false";
                                let c = t.getProperty("maxLength");
                                let d = "5rem";
                                function u() {
                                    if (o.indexOf("Decimal") >= 0) {
                                        return new i({
                                            text: {
                                                text: {
                                                    path: a,
                                                    type: o.indexOf("Decimal") >= 0 ? n.floatType() : new sap.ui.model.type.String
                                                },
                                                formatter: function (e) {
                                                    if (e &&+ e < 0) {
                                                        this.addClass("negativeNumber")
                                                    }
                                                }
                                            }
                                        })
                                    }
                                    return null
                                }
                                c = c ? parseInt(c, 10) : 10;
                                if (c > 50) {
                                    d = "15rem"
                                } else if (c > 9) {
                                    d = "7rem"
                                }
                                return new s(e, {
                                    visible: l && r !== "unit-of-measure" && r !== "currency-code",
                                    sortProperty: t.getProperty("sap:sortable") === "true" ? a : null,
                                    filterProperty: t.getProperty("sap:filterable") === "true" ? a : null,
                                    width: d,
                                    label: new sap.m.Label(
                                        {text: a}
                                    ),
                                    hAlign: o && o.indexOf("Decimal") >= 0 ? "End" : "Begin",
                                    template: u() || new i(
                                        {
                                            text: {
                                                text: {
                                                    path: a,
                                                    type: o.indexOf("Decimal") >= 0 ? n.floatType() : new sap.ui.model.type.String
                                                },
                                                formatter: function (e, t) {
                                                    if (e &&+ e < 0) {
                                                        this.addClass("negativeNumber")
                                                    }
                                                }
                                            }
                                        }
                                    )
                                })
                            }
                        }
                    )
                });
                // # sourceMappingURL=Progress.controller.js.map
