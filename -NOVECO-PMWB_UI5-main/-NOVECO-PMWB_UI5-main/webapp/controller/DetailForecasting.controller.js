sap.ui.define([
    "com/noveco/pmwb/controller/baseController",
    "sap/ui/model/Filter",
    "com/noveco/pmwb/utils/Util",
    "com/noveco/pmwb/utils/Charts",
    "com/noveco/pmwb/utils/chartExpendButton",
    "com/noveco/pmwb/utils/valueHelp",
    "com/noveco/pmwb/custom/Input",
    "../utils/persoUtils",
    "../utils/constParam"
], function (e, t, s, o, n, i, a, r, l) {
    "use strict";
    return e.extend("com.noveco.pmwb.controller.DetailForecasting", {
        onInit: function () {
            i.initHelpDialog(this, this.getView());
            sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
            sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
            sap.ui.getCore().getEventBus().subscribe("settings", "Init", this.layoutInit, this);
            sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);
            sap.ui.getCore().getEventBus().subscribe("ProjectReset", "Open", this.onOpenNew, this);
            sap.ui.getCore().getEventBus().subscribe("Main", "EditToggle", this.editToggle, this);
            const e = this.getView();
            const t = this.getOwnerComponent().getModel("mainModel");
            t.getMetaModel().loaded().then(function () {
                e.setModel(t.getMetaModel(), "meta")
            });
            this._f4Model = new sap.ui.model.json.JSONModel;
            this._f4Model.setSizeLimit(1e5);
            this._oModel = new sap.ui.model.json.JSONModel;
            e.setModel(this._oModel);
            this._uiModel = this.getOwnerComponent().getModel("headerModel");
            e.setModel(this._uiModel, "header");
            this._oModel.setProperty("/edit", false);
            this.setupTable("idDetailForecast", "/rows");
            this.setupTable("idDetForecastDist", "/dist_data");
            this.byId("idType").attachChange(e => {
                this.getDistrib(e.getParameter("selectedItem").getKey())
            });
            this.byId("idDetForecastDist").attachBrowserEvent("keydown", function (e) {
                s.mapEnterToF2(e)
            });
            this.byId("idDetailForecast").attachBrowserEvent("keydown", function (e) {
                s.mapEnterToF2(e)
            });
            this.byId("idDetailForecast").addCustomData(new sap.ui.core.CustomData({key: "persoKey", value: "PersoTable"}));
            o.draw21combination_timeseries(this._oModel, "column", this.getView().byId("idDetFcastVizFrame"));
            n.initExpandButton("idDetFcastChartPanel", "htmlControl", "idDetFcastChartContainer", this)
        },
        onExit: function () {
            sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
            sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
            sap.ui.getCore().getEventBus().unsubscribe("settings", "Init", this.layoutInit, this);
            sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this);
            sap.ui.getCore().getEventBus().unsubscribe("ProjectReset", "Open", this.onOpenNew, this);
            sap.ui.getCore().getEventBus().unsubscribe("Main", "EditToggle", this.editToggle, this)
        },
        closeDialog: function () {
            i.closeDialog()
        },
        onValueHelpOkPress: function (e) {
            i.onValueHelpOkPress(e)
        },
        onFilterBarSearch: function (e) {
            i.onFilterBarSearch(e)
        },
        onOpenNew: function () {
            this.f4_data()
        },
        editToggle: function (e, t, o) {
            if (s.navigationCheck("TAB_DET_CTC_PLAN")) {
                this.setChangeMode(o.edit)
            }
        },
        f4_data: function () {
            const e = this.getOwnerComponent().getModel("mainModel");
            e.callFunction("/f4DetFcastLookup", {
                method: "GET",
                urlParameters: {
                    name: "KALKA"
                },
                success: e => {
                    this._oModel.setProperty("/kalka", e.results)
                },
                error: function () {}
            });
            e.callFunction("/f4DetFcastLookup", {
                method: "GET",
                urlParameters: {
                    name: "LSTAR"
                },
                success: e => {
                    this._oModel.setProperty("/lstar", e.results)
                },
                error: function () {}
            });
            e.callFunction("/f4DetFcastLookup", {
                method: "GET",
                urlParameters: {
                    name: "KOSTL"
                },
                success: e => {
                    this._oModel.setProperty("/kostl", e.results)
                },
                error: function () {}
            });
            e.callFunction("/f4DetFcastLookup", {
                method: "GET",
                urlParameters: {
                    name: "MATKL"
                },
                success: e => {
                    this._oModel.setProperty("/matkl", e.results)
                },
                error: function () {}
            });
            e.callFunction("/f4DetFcastLookup", {
                method: "GET",
                urlParameters: {
                    name: "ARBPL"
                },
                success: e => {
                    this._oModel.setProperty("/arbpl", e.results)
                },
                error: function () {}
            });
            e.callFunction("/f4DetFcastLookup", {
                method: "GET",
                urlParameters: {
                    name: "WERKS"
                },
                success: e => {
                    this._oModel.setProperty("/werks", e.results)
                },
                error: function () {}
            })
        },
        onForcastSelect: function (e) {
            const t = this.byId("idDetailForecast");
            const s = t.getSelectedIndices();
            const o = s.reduce(function (e, s) {
                if (! t.getBinding("rows").getContextByIndex(s).getObject().objnr) {
                    return e
                }
                e.Objnr.push(t.getBinding("rows").getContextByIndex(s).getObject().objnr);
                e.CostItemObjnr.push(t.getBinding("rows").getContextByIndex(s).getObject().costItemObjnr);
                return e
            }, {
                Objnr: [],
                CostItemObjnr: []
            });
            this.getOwnerComponent().getModel("mainModel").callFunction("/backendfunction", {
                method: "GET",
                urlParameters: {
                    Action: "INDEX_CHANGE",
                    Name: "DET_CTC",
                    Value: JSON.stringify(o)
                },
                success: function (e, t) {}
            })
        },
        onReset: function () {
            const e = ["col"];
            s.resetModel(this._oModel, e);
            this._oModel.setProperty("/edit", false)
        },
        setChangeMode: function (e) {
            this._oModel.setProperty("/edit", e);
            this._oModel.setProperty("/col_dist", []);
            this._oModel.setProperty("/dist_data", []);
            this._oModel.setProperty("/c01", []);
            this.byId("idDetailForecast").clearSelection()
        },
        layoutInit: function () {
            console.log("init layout");
            const e = s.getTableColumns("DET_");
            this._oModel.setProperty("/profiles", s.getTableVariants("DET_"));
            const t = s.sortColumns(e);
            const o = "idDetailForecast";
            this.setTableColumns(t, o, "NOVECO.UI5_PMWB_SRV.DetailedForecast", "col", this.byId(o));
            this.applyFilter(t);
            if (e.length !== 0) {
                this.byId("idVarianTreeTable").addCustomData(new sap.ui.core.CustomData({key: "profile", value: e[0].Variant}));
                this.setFreezColumn(this.byId("idDetailForecast"), e)
            }
        },
        highlightVariant: function () {
            const e = s.getTableColumns("DET_");
            if (e.length === 0) {
                return null
            }
            const t = e[0].Variant.replace(/\W/g, "");
            return t
        },
        onTreeRowSelected: function (e, t, o) {
            if (! o || ! s.navigationCheck("TAB_DET_CTC_PLAN")) {
                return
            }
            this.fetchData(true);
            this.byId("idDetailForecast").clearSelection();
            this.getDistrib("GET_HEADER")
        },
        setFreezColumn: function () {
            let e = this._oModel.oData.col.findIndex(e => e.ColumnName === "Icon");
            this.byId("idDetailForecast").setFixedColumnCount(++ e)
        },
        onIconTabBarSelect: function (e, t, o) {
            if (! o || ! s.navigationCheck("TAB_DET_CTC_PLAN")) {
                return
            }
            s.setGlobalVar("T1-ACTIVETAB", "TAB_DET_CTC_PLAN", this.getOwnerComponent().getModel("mainModel"));
            this.fetchData(o.getParameter("key") ? true : false);
            this.setChangeMode(s.editMode());
            this.getDistrib("GET_HEADER")
        },
        onSelectProfile: function (e, t) {
            const o = e;
            this.getOwnerComponent().getModel("mainModel").callFunction("/getProfile", {
                method: "GET",
                urlParameters: {
                    report: "/NOVECO/EPM_WORKBENCH",
                    handle: "DET_",
                    variant: o
                },
                success: (e, t) => {
                    const o = s.sortColumns(e.results);
                    const n = "idDetailForecast";
                    this.setTableColumns(o, n, "NOVECO.UI5_PMWB_SRV.DetailedForecast", "col", this.byId(n));
                    this.applyFilter(e.results)
                },
                error: function (e) {}
            })
        },
        applyFilter: function (e) {
            this.byId("idPO").setPressed(false);
            this.byId("idV").setPressed(false);
            this.byId("idE").setPressed(false);
            this.byId("idM").setPressed(false);
            let s = e.reduce((e, s) => {
                if (s.FilterValue.length !== 0) {
                    e.push(new t(s.ColumnName, sap.ui.model.FilterOperator.EQ, s.FilterValue))
                }
                if (this.byId("id" + s.FilterValue)) {
                    this.byId("id" + s.FilterValue).setPressed(true)
                }
                return e
            }, []);
            if (s.length > 0) {
                s.push(new t("posid", sap.ui.model.FilterOperator.EQ, "*"));
                s = new sap.ui.model.Filter({filters: s, and: false})
            }
            const o = this.byId("idDetailForecast");
            o.getBinding("rows").filter(s, "Application");
            this.updateSums(o)
        },
        onOpenPopover: function (e) {
            r.onOpenPopover(e, this)
        },
        setTableColumns: function (e, t, o, n, i, a) {
            const r = {
                oData: e,
                oModel: this._oModel,
                tableId: t,
                metaTable: o,
                columnDataPath: n,
                oTable: i,
                bSave: a
            };
            s.setTableColumns(r, this.columnFactory.bind(this), this)
        },
        refreshDynColumns: function (e, t, s) {
            const o = this.byId(t);
            let n = false;
            const i = e.reduce(function (e, t) {
                const s = {};
                if (! t.tech && ! t.noOut) {
                    s.ColumnName = t.reptext;
                    s.Visible = t.tech;
                    s.FieldName = t.fieldname;
                    s.OutLen = t.outputlen;
                    if (t.fieldname.slice(0, 3) === "per" && ! n) {
                        n = e.count
                    }
                    e.push(s)
                }
                return e
            }, []);
            if (n) {
                o.setFixedColumnCount(n)
            }
            this._oModel.setProperty("/" + s, i);
            if (! o.getBinding("columns")) {
                o.bindColumns({
                    path: "/" + s,
                    factory: (e, s) => {
                        const o = {};
                        const n = s.getObject();
                        const i = n.ColumnName;
                        const a = n.Visible;
                        const r = function (e, t) {
                            if (e || t === "total" || t.slice(0, 3) === "per") {
                                return "Edm.Decimal"
                            }
                            if (t === "icon" || t === "distType") {
                                return "icon"
                            }
                            return "Edm.String"
                        };
                        o.name = n.FieldName;
                        o.type = r(n.IntLen, n.FieldName);
                        o["sap:label"] = i;
                        o.maxLength = n.OutLen;
                        return this.columnFactory(i, a, o, t + o.name)
                    }
                })
            }
        },
        fetchData: function (e) {
            const t = this.getOwnerComponent().getModel("mainModel");
            const s = {
                action: e ? "RELOAD" : "PASS",
                parameters: JSON.stringify(
                    {
                        Action: e ? "RELOAD" : "PASS"
                    }
                )
            };
            t.callFunction("/actionDetailFcast", {
                method: "GET",
                urlParameters: s,
                success: (e, t) => {
                    this.updateFcastModel(JSON.parse(e.actionDetailFcast.jsonString1))
                },
                error: function (e) {}
            })
        },
        _successOnSubmitChanges: function () {
            sap.ui.getCore().getEventBus().publish("main", "updateModel", this)
        },
        updateFcastModel: function (e) {
            const t = this.byId("idDetailForecast");
            t.clearSelection();
            this._oModel.setProperty("/data", e);
            const o = ["posid"];
            this._oModel.setProperty("/rows", s.doGroup1(o, this._oModel.oData.data, this._oModel.oData.col));
            this.updateSums(t);
            s.setBusyTabPanel(false)
        },
        setNavControls: function (e) {
            s.ProjectTree().getShowOverlay(e);
            const t = s.getIconTabBar();
            if (e) {
                $($(t.getDomRef()).children()[0]).addClass("avoid-clicks")
            } else {
                $($(t.getDomRef()).children()[0]).removeClass("avoid-clicks")
            }
        },
        getDistrib: function (e) {
            const t = {};
            t.action = e;
            t.parameters = JSON.stringify({Row: 0});
            const s = this.getOwnerComponent().getModel("mainModel");
            s.callFunction("/actionDetailFcast", {
                method: "GET",
                urlParameters: t,
                success: (e, s) => {
                    switch (t.action) {
                        case "GET_HEADER":
                            if (e.actionDetailFcast.jsonString4.length > 0) {
                                this._oModel.setProperty("/ui", JSON.parse(e.actionDetailFcast.jsonString4))
                            }
                            this.setNavControls(this._oModel.oData.ui.ischanged);
                            break;
                        case "DIST_QTY":
                        case "DIST_VALUE":
                        case "ADD_YEAR":
                        case "DISTRIB":
                            const t = e.actionDetailFcast.jsonString2.length > 0 ? JSON.parse(e.actionDetailFcast.jsonString2) : [];
                            t.forEach(function (e) {
                                e.fieldname = e.fieldname.toLowerCase().replace(/_+(.)/g, function (e, t) {
                                    return t.toUpperCase()
                                })
                            });
                            this._oModel.setProperty("/dist_data", e.actionDetailFcast.jsonString2.length > 0 ? JSON.parse(e.actionDetailFcast.jsonString1) : []);
                            this.refreshDynColumns(t, "idDetForecastDist", "col_dist");
                            this.setGraph();
                            break;
                        case "DIST_CHANGE":
                            this._oModel.setProperty("/dist_data", e.actionDetailFcast.jsonString1.length > 0 ? JSON.parse(e.actionDetailFcast.jsonString1) : [])
                    }
                }
            })
        },
        setGraph: function () {
            const e = this._oModel.oData.col_dist.filter(e => e.FieldName.indexOf("per") === 0).map(e => ({period: e.ColumnName, value: this._oModel.oData.dist_data[1][e.FieldName]
            }));
            const t = new sap.viz.ui5.data.FlattenedDataset({
                dimensions: [
                    {
                        name: "Period",
                        value: "{period}"
                    }
                ],
                measures: [
                    {
                        name: "Value",
                        value: "{value}"
                    }
                ],
                data: {
                    path: "/c01"
                }
            });
            const s = new sap.viz.ui5.controls.common.feeds.FeedItem({uid: "valueAxis", type: "Measure", values: ["Value"]}),
                o = new sap.viz.ui5.controls.common.feeds.FeedItem({uid: "categoryAxis", type: "Dimension", values: ["Period"]});
            const n = [s, o];
            const i = {
                legend: {
                    visible: false
                }
            };
            this.getView().byId("idDetFcastVizFrame").vizUpdate({feeds: n, data: t, properties: i});
            this._oModel.setProperty("/c01", e)
        },
        onSelectionChange: function (e) {
            this.getDistrib(e.getParameter("selectedItem").getKey())
        },
        onAction: function (e) {
            const t = {};
            const o = e.getSource().data("Action");
            if (o === "DISTRIB" || o === "ADD_YEAR") {
                this.getDistrib(o);
                return
            }
            const n = this.byId("idDetailForecast");
            const i = this.byId("idDetailForecast").getSelectedIndices();
            const a = i.reduce(function (e, t) {
                e.Objnr.push(n.getBinding("rows").getContextByIndex(t).getObject().objnr);
                e.CostItemObjnr.push(n.getBinding("rows").getContextByIndex(t).getObject().costItemObjnr);
                return e
            }, {
                Objnr: [],
                CostItemObjnr: []
            });
            t.action = e.getSource().data("Action");
            t.parameters = JSON.stringify({objnr: a.Objnr.join(), costItemObjnr: a.CostItemObjnr.join()});
            const r = this.getOwnerComponent().getModel("mainModel");
            r.callFunction("/actionDetailFcast", {
                method: "GET",
                urlParameters: t,
                success: (e, o) => {
                    const n = function (e) {
                        const t = s.getIconTabBar();
                        t ?. setSelectedKey("TAB_FORECAST");
                        t ?. fireSelect()
                    };
                    if (t.action === "CONFIRM") {
                        this._successOnSubmitChanges(this)
                    }
                    if (t.action === "CANCEL" || t.action === "CONFIRM") {
                        this.setNavControls(false);
                        n();
                        this._oModel.setProperty("/ui", []);
                        this._oModel.setProperty("/dist_data", []);
                        this._oModel.setProperty("/c01", [])
                    } else {
                        this.updateFcastModel(JSON.parse(e.actionDetailFcast.jsonString1))
                    }
                },
                error: function (e) {}
            })
        },
        onToggle: function (e) {
            const s = e.getParameter("id");
            const o = e.getParameter("pressed");
            if (s.indexOf("idView") >= 0) {
                this.byId("mainSpliter").setSize(o ? "100%" : "40%")
            } else {
                this.byId("idPO").setPressed(s.indexOf("idPO") >= 0 ? o : false);
                this.byId("idV").setPressed(s.indexOf("idV") >= 0 ? o : false);
                this.byId("idE").setPressed(s.indexOf("idE") >= 0 ? o : false);
                this.byId("idM").setPressed(s.indexOf("idM") >= 0 ? o : false);
                const n = [];
                let i = [];
                const a = this.byId("idDetailForecast");
                if (o) {
                    n.push(new t("kalka", sap.ui.model.FilterOperator.EQ, e.getSource().data("Filter")));
                    n.push(new t("posid", sap.ui.model.FilterOperator.EQ, "*"));
                    i = new sap.ui.model.Filter({filters: n, and: false})
                }
                a.getBinding("rows").filter(i, "Application");
                this.updateSums(a)
            }
        },
        updateSums: function (e) {
            const t = e.getBinding("rows").getRootContexts();
            t.forEach(function (e, t, s) {
                const o = e.getObject();
                Object.keys(o).forEach(function (e) {
                    if (typeof o[e] === "number") {
                        o[e] = 0
                    }
                });
                let n;
                if (s.length !== t + 1) {
                    const t = this.byId("idDetailForecast");
                    let s = o.nodes;
                    if (o.nodes && t.getBinding("rows").oCombinedFilter) {
                        const e = t.getBinding("rows").oCombinedFilter.aFilters.find(e => e.sPath === "kalka");
                        s = o.nodes.filter(t => {
                            if (e && t.kalka === e.oValue1) {
                                return t
                            }
                            return null
                        })
                    }
                    n = s.reduce(function (e, t) {
                        Object.keys(e).forEach(function (s) {
                            if (typeof e[s] === "number") {
                                e[s] = e[s] + + t[s]
                            }
                        });
                        return e
                    }, e.getObject())
                } else {
                    s.pop();
                    n = s.reduce(function (e, t) {
                        Object.keys(o).forEach(function (e) {
                            if (typeof o[e] === "number") {
                                o[e] = o[e] + + t.getObject()[e]
                            }
                        });
                        return e
                    }, e.getObject())
                } e.getModel().setProperty(e.getPath(), n)
            }, this)
        },
        setupTable: function (e, t) {
            const s = this.byId(e);
            s.bindRows({
                path: t,
                parameters: {
                    arrayNames: ["nodes"]
                }
            })
        },
        onPersoButtonPressed: function (e) {
            const t = "idDetailForecast";
            this["_oTPC" + t].openDialog(r.get_oTPC_dialog_params())
        },
        onPersoRestore: function (e) {
            const t = "idDetailForecast";
            const s = this["_oTPC" + t];
            const o = l.persoHandle.call(this, t);
            s.getPersoService().delPersData();
            s.getPersoService().selectProfile(this._oModel.oData[o.colPath].find(e => e.TableName === o.handle).Variant, o, this)
        },
        handleTableValueHelpConfirm: function (e) {
            const t = e.getParameter("selectedItem");
            if (t) {
                this.byId(this.inputId).setValue(t.getBindingContext().getObject().Bname);
                this.readRefresh(e)
            }
            this.oDialog.getBinding("items").filter([]);
            this.oDialog.destroy()
        },
        handleTableValueHelpSearch: function (e) {
            let s;
            const o = e.getParameter("value");
            switch (e.getSource().getBinding("items").getPath()) {
                case "/f4pernrSet": s = new t("Nachn", sap.ui.model.FilterOperator.Contains, o.toUpperCase());
                    break;
                case "/F4werksSet": s = new t("Werks", sap.ui.model.FilterOperator.Contains, o.toUpperCase());
                    break;
                default:
                    return
            }
            const n = e.getSource().getBinding("items");
            n.filter([s])
        },
        _configF4Dialog: function (e) {
            let t,
                s;
            switch (e.data("fldName")) {
                case "Pernr": s = "/f4pernrSet";
                    t = {
                        title: "{Pernr}",
                        description: "{Vorna} {Nachn}"
                    };
                    break;
                case "Werks": s = "/F4werksSet";
                    t = {
                        title: "{Werks}",
                        description: "{Name1}"
                    };
                    break;
                default:
                    return
            }
            const o = new sap.m.StandardListItem(t);
            this._oDialog.unbindAggregation("items");
            this._oDialog.bindAggregation("items", {
                path: s,
                template: o
            })
        },
        columnFactory: function (e, t, o, n) {
            const r = o.name;
            const l = o.type;
            const c = o["sap:label"];
            const d = o["sap:visible"] !== "false" && ! t;
            let u = o.maxLength;
            let p;
            u = u ? parseInt(u, 10) : 7;
            switch (r) {
                case "icon":
                case "distType": p = "2rem";
                    break;
                case "costObject": p = "5rem";
                    break;
                case "description": p = "11rem";
                    break;
                case "total": p = "7rem";
                    break;
                default:
                    if (r.slice(0, 3) === "per") {
                        p = "7rem"
                    } else if (u >= 15) {
                        p = "11rem"
                    } else if (u >= 7) {
                        p = "8rem"
                    } else if (u >= 6) {
                        p = "5rem"
                    } else {
                        p = "3rem"
                    }
            }
            const h = new sap.m.Text({
                text: {
                    path: r,
                    type: l.indexOf("Decimal") >= 0 ? s.floatType(2) : new sap.ui.model.type.String
                },
                wrapping: false
            }).addStyleClass("novTxtLeftMargin");
            const g = new sap.m.Link({
                text: {
                    path: r,
                    type: new sap.ui.model.type.String
                },
                emphasized: true,
                press: function (e) {
                    const t = e.getSource().getText();
                    s.navigateTreeByPosid(t)
                }
            }).addStyleClass("hyperLinkColor novLnkMargin");
            const m = (e, t) => {
                const o = e.getSource().getParent().getIndex();
                const n = this.byId("idDetailForecast").getContextByIndex(o);
                const i = [n.getProperty("objnr"), n.getProperty("kstar"), t, "detctcforecast"].toString();
                this.getOwnerComponent().getModel("mainModel").callFunction("/backendfunction", {
                    method: "GET",
                    urlParameters: {
                        Action: "DRILDOWN",
                        Name: "DRILDOWN",
                        Value: i
                    },
                    success: function (e, t) {
                        if (e.results[0].Value) {
                            const e = s.getHostUrl() + i + ";L_CTRL-LOW=" + "detctcforecast";
                            window.open(e, "_blank")
                        }
                    },
                    error: function (e) {}
                })
            };
            const f = new sap.m.Link({
                text: {
                    path: r,
                    type: r === "posid" || r === "actName" ? new sap.ui.model.type.String : s.floatType()
                },
                enabled: {
                    path: "posid",
                    formatter: function (e) {
                        return ! e || r === "posid" ? true : false
                    }
                },
                press: function (e) {
                    m(e, r)
                }
            }).addStyleClass("hyperLinkColor novLnkMargin");
            const b = function (e) {
                if (r === "actualCost") {
                    return true
                } else {
                    return false
                }
            };
            const C = new sap.ui.core.Icon({
                src: {
                    parts: [
                        {
                            path: "Icon"
                        }, {
                            path: "icon"
                        }
                    ],
                    formatter: function (e, t) {
                        if (e === "@BL@" || t === "@BL@") {
                            return "sap-icon://sales-order"
                        }
                        if (e === "@FD@" || t === "@FD@") {
                            return "sap-icon://lead"
                        }
                        if (e === "@K4@" || t === "@K4@") {
                            return "sap-icon://shipping-status"
                        }
                        if (e === "@AT@" || t === "@AT@") {
                            return "sap-icon://extra/icon-material"
                        }
                        return null
                    }
                },
                color: "#495e70",
                visible: true
            });
            const y = ["Icon", "icon"].includes(r);
            const D = [
                "kalka",
                "lstar",
                "kostl",
                "arbpl",
                "werks",
                "pernr"
            ].includes(r);
            const T = [
                "kalka",
                "pernr",
                "kostl",
                "lstar",
                "meeht",
                "ekorg",
                "ekgrp",
                "lifnr",
                "arbpl"
            ].includes(r);
            const F = [
                "pernr",
                "kostl",
                "lstar",
                "shText",
                "estCtc",
                "preis",
                "kalka",
                "estQtc",
                "per",
                "ekorg",
                "ekgrp",
                "menge",
                "lifnr",
                "matkl",
                "lgort",
                "matnr",
                "snum"
            ];
            const k = [
                ... F,
                "poVowdPrct",
                "poAccruedOwaer",
                "poCtcOwaer",
                "meeht",
                "poCtcTwaer",
                "poAccruedTwaer",
                "Werks",
                "delivDate",
                "meins",
                "arbpl"
            ].includes(r);
            const w = ["shText", "kostl", "lstar", "kalka"].includes(r);
            const O = e => {
                const t = e.getId() === "change" ? "value" : "selected";
                const o = e.getSource().getBindingContext().getObject();
                const n = e.getSource().data("fldName").toUpperCase();
                const i = $(e.getSource().getDomRef());
                const a = $(i.parentsUntil("table")[i.parentsUntil("table").length - 1]).parent().control()[0];
                const r = a.getId();
                const l = t === "value" ? s.numberValidation(e, w || T) : e.getParameter("selected");
                if (! l && ! T) {
                    return
                }
                const c = {};
                const d = {};
                c.action = r.indexOf("idDetForecastDist") >= 0 ? "DIST_CHANGE" : "CHANGE";
                d.FieldName = n;
                d.FieldValue = l ? l : e.getSource().getDOMValue();
                if (c.action === "DIST_CHANGE") {
                    d.row = $(i.parentsUntil("tbody")[i.parentsUntil("tbody").length - 1]).index() + 1
                } else {
                    d.objnr = o.objnr;
                    d.costItemObjnr = o.costItemObjnr
                } c.parameters = JSON.stringify(d);
                const u = this.getOwnerComponent().getModel("mainModel");
                u.callFunction("/actionDetailFcast", {
                    method: "GET",
                    urlParameters: c,
                    success: (e, t) => {
                        if (c.action === "DIST_CHANGE") {
                            this._oModel.setProperty("/ui", JSON.parse(e.actionDetailFcast.jsonString4));
                            this._oModel.setProperty("/dist_data", JSON.parse(e.actionDetailFcast.jsonString1));
                            this.setGraph();
                            this.setNavControls(this._oModel.oData.ui.ischanged)
                        } else {
                            this.updateFcastModel(JSON.parse(e.actionDetailFcast.jsonString1));
                            this.getDistrib("GET_HEADER")
                        }
                    },
                    error: function (e) {}
                })
            };
            const S = function () {
                let e;
                switch (r) {
                    case "lstar": e = "/lstar";
                        break;
                    case "kalka": e = "/kalka";
                        break;
                    case "kostl": e = "/kostl";
                        break;
                    case "matkl": e = "/matkl";
                        break;
                    case "arbpl": e = "/arbpl";
                        break;
                    case "werks": e = "/werks";
                        break;
                    case "pernr": e = "Mainmodel>/f4pernrSet";
                        break;
                    default:
                        return null
                }
                return {
                    path: e,
                    templateShareable: true,
                    template: new sap.ui.core.ListItem(
                        {text: "{text}", key: "{text}", additionalText: "{additionalText}"}
                    )
                }
            };
            const P = function (e) {
                if (y) {
                    return "Center"
                }
                if (! e) {
                    return "Begin"
                }
                if (e.indexOf("Decimal") >= 0) {
                    return "End"
                }
                if (e.indexOf("Icon") >= 0 || e.indexOf("icon") >= 0) {
                    return "Center"
                }
                return "Begin"
            };
            const M = function (e) {
                i.openValueHelp(e)
            };
            const I = function (e) {
                const t = new sap.m.Text({
                    text: {
                        path: r,
                        type: l.indexOf("Decimal") >= 0 ? s.floatType() : new sap.ui.model.type.String
                    },
                    wrapping: false,
                    visible: {
                        path: "posid",
                        formatter: function (e) {
                            return e ? true : false
                        }
                    }
                }).addStyleClass("novTxtLeftMargin");
                const o = new a({
                    value: {
                        parts: [
                            {
                                path: r,
                                type: l.indexOf("Decimal") >= 0 ? s.floatType() : new sap.ui.model.type.String
                            }, {
                                path: "posid"
                            }
                        ],
                        formatter: function (e, t) {
                            return e
                        }
                    },
                    inputColorMode: {
                        normal: "#f7f7f7",
                        edit: "#ffffff",
                        fixed: "aliceblue"
                    },
                    editable: {
                        parts: [
                            {
                                path: "header>/ctrl/edit"
                            }, {
                                path: "kalka"
                            }
                        ],
                        formatter: function (e, t) {
                            if (! e) {
                                return false
                            }
                            if (t === "PO") {
                                return [
                                    "poVowdPrct",
                                    "poCtcTwaer",
                                    "poCtcOwaer",
                                    "poAccruedTwaer",
                                    "poAccruedOwaer"
                                ].includes(r)
                            }
                            if (t === "E" || t === "P" || t === "R") {
                                return [
                                    "kakla",
                                    "estCtc",
                                    "estQtc",
                                    "preis",
                                    "kostl",
                                    "lstar",
                                    "arbpl",
                                    "Werks",
                                    "pernr",
                                    "shText"
                                ].includes(r)
                            }
                            if (t === "V") {
                                return [
                                    "kalka",
                                    "Werks",
                                    "matkl",
                                    "meeht",
                                    "meins",
                                    "estCtc",
                                    "estQtc",
                                    "menge",
                                    "preis",
                                    "shText",
                                    "pernr",
                                    "lifnr",
                                    "ekorg",
                                    "ekgrp",
                                    "lgort",
                                    "delivDate",
                                    "poAccruedTwaer",
                                    "poAccruedOwaer"
                                ].includes(r)
                            }
                            if (t === "M") {
                                return [
                                    "kalka",
                                    "estCtc",
                                    "estQtc",
                                    "menge",
                                    "preis",
                                    "matnr",
                                    "Werks",
                                    "lifnr",
                                    "ekorg",
                                    "ekgrp",
                                    "lgort",
                                    "delivDate",
                                    "poAccruedTwaer",
                                    "poAccruedOwaer",
                                    "meins"
                                ].includes(r)
                            }
                            if (t === "S") {
                                return [
                                    "kalka",
                                    "estCtc",
                                    "estQtc",
                                    "menge",
                                    "preis",
                                    "snum",
                                    "Werks",
                                    "lifnr",
                                    "ekorg",
                                    "ekgrp",
                                    "lgort",
                                    "delivDate",
                                    "poAccruedTwaer",
                                    "poAccruedOwaer",
                                    "meins"
                                ].includes(r)
                            }
                            if (t === "PR") {
                                return false
                            }
                            return [
                                "kalka",
                                "estCtc",
                                "estQtc",
                                "preis",
                                "shText",
                                "matnr",
                                "snum",
                                "Werks",
                                "lifnr",
                                "ekorg",
                                "ekgrp",
                                "lgort",
                                "delivDate",
                                "matkl",
                                "meeht",
                                "poAccruedTwaer",
                                "poAccruedOwaer",
                                "pernr",
                                "kostl",
                                "lstar",
                                "arbpl"
                            ].includes(r)
                        }
                    },
                    visible: {
                        path: "posid",
                        formatter: function (e) {
                            return ! e ? true : false
                        }
                    },
                    showSuggestion: D,
                    showValueHelp: T,
                    valueHelpRequest: function (e) {
                        M(e, r)
                    },
                    suggestionItems: S(),
                    change: O,
                    textAlign: P(l)
                }).addCustomData(new sap.ui.core.CustomData({key: "fldName", value: r}));
                const i = new sap.m.HBox(n + "HBox1", {
                    items: [
                        o, t
                    ],
                    justifyContent: sap.m.FlexJustifyContent.End
                }).addStyleClass("novFlexStretch");
                return i
            };
            return new sap.ui.table.Column(n, {
                visible: d,
                grouped: false,
                sorted: false,
                sortProperty: false,
                filterProperty: false,
                showFilterMenuEntry: false,
                showSortMenuEntry: false,
                width: p,
                autoResizable: true,
                label: new sap.m.Label(
                    {text: c}
                ),
                template: k ? I() : r === "posid" || r === "actName" ? g : b(r) ? f : y ? C : h,
                hAlign: P(l)
            })
        }
    })
});
// # sourceMappingURL=DetailForecasting.controller.js.map
