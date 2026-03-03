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
], function (e, t, n, o, r, i, s, a, l, u) {
    "use strict";
    return e.extend("com.noveco.pmwb.controller.ganttUtilizationView", {
        onInit: function () {},
        constructor: function (t) {
            sap.ui.getCore().getEventBus().subscribe("ganttTree", "total_horizon_update", this.horizonUpdate, this);
            this._parent = t;
            return e.call(this)
        },
        destroy: function () {
            sap.ui.getCore().getEventBus().unsubscribe("ganttTree", "total_horizon_update", this.horizonUpdate, this)
        },
        projectRowSelected: function (e, t, n) {
            this._objnr = e;
            this._path = n;
            if (!this._fragment.getTable()) {
                return
            }
            this._fragment.getTable().clearSelection();
            this._oModel.setProperty("/reportBtn", false);
            this._oModel.setProperty("/res_rows", this.buildChart(t))
        },
        fnResNameSelectChange: function () {
            let e = sap.ui.core.Fragment.byId("resChart", "idResNameSelect").getSelectedKey();
            e = e === this._fragment.getModel("i18n").getResourceBundle().getText("C08") ? null : e;
            this._resNameSave = e;
            const t = this.buildChart(e);
            this._oModel.setProperty("/res_rows", t)
        },
        mapAllocations: function (e, t) {
            return
        },
        selectRow: function (e) {
            this._fragment.setBusy(true);
            const t = e.getSource().getBindingContext().getObject();
            const n = sap.ui.core.Fragment.byId("resChart", "idResNameSelect").getSelectedKey();
            const o = {};
            this._resNameSave = n === this._fragment.getModel("i18n").getResourceBundle().getText("C08") ? null : n;
            const r = t.nodes && t.nodes.length > 0;
            o.res_name = t.RES_NAME;
            if (e.getParameter("selected")) {
                if (r) {
                    o.res_node_keys = t.nodes.reduce(function (e, t) {
                        e.push(t.NODE_KEY);
                        return e
                    }, []);
                    o.objnr = t.OBJNR
                } else {
                    o.res_node_keys = [t.NODE_KEY];
                    o.objnr = t.LINK_OBJNR
                }
            } else {
                o.res_node_keys = [];
                if (r) {
                    t.nodes.forEach(function (e) {
                        o.res_node_keys.push(this._oModel.oData.PROJECT_TREE_ALLOCATION.find(t => t.NAME === e.NAME && t.OBJNR === e.LINK_OBJNR).NODE_KEY)
                    }.bind(this));
                    o.objnr = t.OBJNR
                } else {
                    o.res_node_keys.push(this._oModel.oData.PROJECT_TREE_ALLOCATION.find(e => e.NAME === t.NAME && e.OBJNR === t.LINK_OBJNR).NODE_KEY);
                    o.objnr = t.LINK_OBJNR
                }
            }
            this._mainModel.callFunction("/actionResPlan", {
                method: "GET",
                urlParameters: {
                    action: e.getParameter("selected") ? "allocResAlv" : "deallocResProj",
                    parameters: JSON.stringify(o)
                },
                success: function (e, n) {
                    sap.ui.getCore().getEventBus().publish("gantt", "refreshTree", {res_name: t.RES_NAME});
                    this.getResourceAllocation();
                    this._fragment.setBusy(false)
                }.bind(this),
                error: function (e) {}
            })
        },
        horizonUpdate: function (e, t, n) {
            this._fragment.getAxisTimeStrategy().setTotalHorizon(n)
        },
        getData: function (e) {
            this._oModel = this._parent._oModel;
            this._treeModel = this._parent._treeModel;
            this._uiModel = this._parent._uiModel;
            this._mainModel = this._parent.mainModel();
            this._fragment = this._parent._resFragment;
            this._objnr = e.getObject().Objnr;
            this._path = e.getPath();
            this._resNameSave = null;
            this._oModel.setProperty("/selResources", []);
            o.syncHorizon(this._fragment);
            o.setTableBinding("/res_rows", this._fragment.getTable(), 1);
            const n = [];
            n.push({
                maxLength: "2rem",
                name: "SELECT_ROW",
                "sap:gantt_order": "2",
                "sap:gantt_visible": "true",
                "sap:label": "-",
                type: "Edm.String"
            });
            o.setTableColumns({
                variant: "RESPLAN_RES",
                extraColumns: n,
                columnOrder: [
                    "POST1",
                    "SELECT_ROW",
                    "RES_NAME",
                    "EXCEPTION",
                    "AVAILABLE_HRS",
                    "ALLOCATED_HRS",
                    "NOT_ALLOCATED_HRS",
                    "IDENTIFICATION"
                ],
                sMetaTable: "NOVECO.UI5_PMWB_SRV.ResourceNode",
                labelReplace: {
                    POST1: this._mainModel.getMetaModel().getODataEntityType("NOVECO.UI5_PMWB_SRV.ProjectNode").property.find(e => e.name === "ProjId")["sap:label"]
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
            t.setGlobalVar("GV_GANTT_RES_SIM", "X")
        },
        _resLoaded: function (e) {
            if (! e) {
                return this._treeModel.getProperty("/resLoaded")
            }
            this._treeModel.setProperty("/resLoaded", e);
            return null
        },
        pressButton: function (e) {
            this._fragment.setBusy(true);
            if (e) {
                if (!this._resLoaded()) {
                    this._resLoaded(true)
                }
                this.getResourceAllocation(this._resNameSave)
            } else {
                this._mainModel.callFunction("/actionResPlan", {
                    urlParameters: {
                        action: "epm_to_res_sync",
                        parameters: " "
                    },
                    success: function (e) {
                        if (!this._resLoaded()) {
                            this._resLoaded(true)
                        }
                        this.getResourceAllocation(this._resNameSave)
                    }.bind(this)
                })
            }
        },
        monthDays: function (e) {
            const t = e.slice(0, 4);
            const n = e.slice(4);
            return new Date(t, n, 0).getDate()
        },
        getResNameScope: function () {},
        buildChart: function (e) {
            const n = this._oModel.getProperty("/PROJECT_TREE_ALLOCATION");
            if (!this._objnr) {
                this._objnr = n.find(e => e.TYPE === "PD").OBJNR;
                this._path = "/rows/nodes/0"
            }
            const r = t.getChildren(this._oModel.getProperty("/rows"), this._path).reduce(function (e, t) {
                if (! t.PlanAllowed) {
                    return e
                }
                const n = this._oModel.oData.PROJECT_TREE_ALLOCATION.find(e => e.OBJNR === t.Objnr && e.REQUIRED_BY_PERIOD);
                if (n) {
                    n.strDate = t.Plfaz ? o.dateToAbap(t.Plfaz).slice(6) : undefined;
                    n.finDate = t.Plsez ? o.dateToAbap(t.Plsez).slice(6) : undefined;
                    n.strBuper = t.Plfaz ? o.dateToAbap(t.Plfaz).slice(0, 6) : undefined;
                    n.finBuper = t.Plsez ? o.dateToAbap(t.Plsez).slice(0, 6) : undefined;
                    e.push(n)
                }
                return e
            }.bind(this), []);
            return this.MultiRowInfo(r, e)
        },
        MultiRowInfo: function (e, t) {
            const n = this._resNameSave ? this._resNameSave : t;
            let o = [];
            const i = this._fragment.getModel("i18n").getResourceBundle().getText("C08");
            let a = [i];
            const l = this._oModel.oData.PERIODS_IN_SCOPE.map(function (e) {
                return {BUPER: e.BUPER.toString()}
            });
            const u = {
                min: s.abapTimestampToDate(l[0].BUPER + "01"),
                max: s.abapTimestampToDate(l[l.length - 1].BUPER + "" + this.monthDays(l[l.length - 1].BUPER + ""))
            };
            e.forEach(function (e) {
                let t = e.REQUIRED_BY_PERIOD.reduce(function (e, t) {
                    if (! e.find(e => e === t.RES_NAME)) {
                        e.push(t.RES_NAME)
                    }
                    return e
                }, []);
                t = [...new Set(t)];
                a = a.concat(t);
                if (n && t.filter(e => e === n.length >= 1)) {
                    t = t.filter(e => e === n)
                }
                const r = function (t, n) {
                    if (! e.ALLOCATION) {
                        return 0
                    }
                    const o = e.ALLOCATION.reduce((e, o) => o.BUPER === t && o.RES_NAME === n ? e + o.ALLOC : e, 0);
                    return o
                };
                o = t.reduce(function (t, n) {
                    const o = e ? l.reduce(function (t, o) {
                        const i = e.REQUIRED_BY_PERIOD.find(e => e.BUPER + "" === o.BUPER + "" && e.RES_NAME === n);
                        const a = e.strBuper && e.strBuper === o.BUPER ? o.BUPER + e.strDate : false;
                        const l = e.finBuper && e.finBuper === o.BUPER ? o.BUPER + e.finDate : false;
                        const u = {
                            Buper: o.BUPER,
                            AvailableHrs: r.call(this, o.BUPER, n),
                            start: s.abapTimestampToDate(a ? a : o.BUPER + "01"),
                            end: s.abapTimestampToDate(l ? l : o.BUPER + this.monthDays(o.BUPER)),
                            MEINH: e.MEINH
                        };
                        const d = function (t, n, o) {
                            return {
                                Buper: t,
                                RequiredHrs: 0,
                                AvailableHrs: 0,
                                start: n,
                                end: o,
                                MEINH: e.MEINH
                            }
                        };
                        if (i) {
                            u.RequiredHrs = i.REQUIRED_HRS;
                            u.middle = this.fnMiddle(s.abapTimestampToDate(o.BUPER + "01"));
                            u.MEINH = e.MEINH
                        } else {
                            u.RequiredHrs = 0
                        } u.label = Math.round(u.AvailableHrs) + "/" + Math.round(u.RequiredHrs) + " " + e.MEINH;
                        if (a) {
                            t.push(d(o.BUPER + "S", s.abapTimestampToDate(o.BUPER + "01"), new Date(s.abapTimestampToDate(a).setDate(s.abapTimestampToDate(a).getDate() - 1))))
                        }
                        t.push(u);
                        if (l) {
                            t.push(d(o.BUPER + "F", new Date(s.abapTimestampToDate(l).setDate(s.abapTimestampToDate(l).getDate() + 1)), s.abapTimestampToDate(o.BUPER + this.monthDays(o.BUPER))))
                        }
                        return t
                    }.bind(this), []) : [];
                    t.push({
                        OBJNR: e.OBJNR,
                        IDENTIFICATION: e.IDENTIFICATION,
                        Type: e.TYPE,
                        RES_NAME: n,
                        periods: o,
                        nodes: this.resource_info(n, e.OBJNR)
                    });
                    return t
                }.bind(this), o)
            }.bind(this));
            const d = o.length > 1 ? false : true;
            const c = {
                nodes: o.reduce(function (e, t) {
                    const n = t.periods.reduce((e, t) => t.AvailableHrs ? e + + t.AvailableHrs : e, 0);
                    const o = t.nodes.reduce((e, t) => e + t.AVAILABLE_HRS, 0);
                    const r = () => t.nodes.find(e => e.AVAIL_BY_PERIOD && e.AVAIL_BY_PERIOD.find(e => e.AVAILABLE_HRS<e.ALLOCATED_HRS)&&e.ALLOCATION.find(e=>e.OBJNR === t.OBJNR && e.OVER_ALLOCATED)) ? {
                        line: "#ff3333",
                        fill: "#ff9494"
                    } : {
                        line: "#5ea9ff",
                        fill: "#94dfff"
                    };
                    const i = {
                        ID: t.OBJNR + t.RES_NAME,
                        ProjId: t.IDENTIFICATION,
                        Type: t.Type,
                        OBJNR: t.OBJNR,
                        RES_NAME: t.RES_NAME,
                        AVAILABLE_HRS: o,
                        ALLOCATED_HRS: n,
                        isLink: true,
                        POST1: this._oModel.oData.PROJECT_TREE_ALLOCATION.find(e => e.OBJNR === t.OBJNR).POST1,
                        hideSelect: ! d,
                        header: true,
                        AVAIL_BY_PERIOD: t.periods.filter(e => e.RequiredHrs !== 0),
                        utilization: [
                            {
                                ID: t.OBJNR + t.RES_NAME + "01",
                                startDate: u.min,
                                finishDate: u.max,
                                periods: t.periods,
                                lineColor: r(t).line,
                                fillColor: r(t).fill
                            }
                        ],
                        labels: t.periods,
                        nodes: d ? t.nodes : null,
                        NAME: t.nodes.reduce(
                            (e, t) => [
                                ... e,
                                t.NAME
                            ],
                            []
                        ).toString()
                    };
                    i.SELECT_ROW = i.nodes && i.nodes.length > 0 ? i.nodes.some(e => e.SELECT_ROW) : false;
                    i.PARTIAL_ROW = i.nodes && i.nodes.length > 0 ? i.nodes.some(e => ! e.SELECT_ROW) : false;
                    e.push(i);
                    return e
                }.bind(this), [])
            };
            if (! a.find(e => e === n)) {
                a.push(n)
            }
            a = [...new Set(a)];
            this._oModel.setProperty("/resNames", a.filter(e => e).sort().map(e => ({Name: e})));
            if (! n) {
                this._oModel.setProperty("/SelectedName", i)
            } else {
                this._oModel.setProperty("/SelectedName", n)
            }
            const _ = this._oModel.oData.PROJECT_TREE_ALLOCATION.filter(e => e.REQUIRED_BY_PERIOD).reduce(function (e, t) {
                if (n && t.REQUIRED_BY_PERIOD.find(e => e.RES_NAME === n)) {
                    e.push(t.OBJNR)
                } else if (! n && t.REQUIRED_BY_PERIOD.find(e => a.find(t => t === e.RES_NAME))) {
                    e.push(t.OBJNR)
                }
                return e
            }, []);
            sap.ui.getCore().getEventBus().publish("gantt", "highlightRows", _);
            const E = c.nodes.reduce(function (e, t, n) {
                e["PATH:" + t.ID + "|SCHEME:default[" + n + "]"] = r.getExpandModel();
                return e
            }, {});
            this._fragment._oExpandModel.mExpanded = E;
            return c
        },
        resource_info: function (e, t) {
            const n = this._oModel.oData.RES_TREE_ALLOCATION.reduce(function (n, o) {
                if (o.TYPE !== "PER") {
                    return n
                }
                if (o.RES_NAME !== e) {
                    return n
                }
                o.Type = o.TYPE;
                if (o.AVAIL_BY_PERIOD && o.AVAIL_BY_PERIOD.length > 0) {
                    o.SELECT_ROW = o.ALLOCATION && o.ALLOCATION.length > 0 && o.ALLOCATION.filter(e => e.OBJNR === t).length > 0 ? true : false;
                    o.LINK_OBJNR = t;
                    o.AVAIL_BY_PERIOD.forEach(function (e) {
                        e.ALLOCATED_HRS = e.ALLOCATED_HRS ? e.ALLOCATED_HRS : 0;
                        e.AVAILABLE_HRS = e.AVAILABLE_HRS ? e.AVAILABLE_HRS : 0;
                        e.NON_ALLOCATED_HRS = e.NON_ALLOCATED_HRS ? e.NON_ALLOCATED_HRS : 0;
                        e.START = s.abapTimestampToDate(e.BUPER + "01");
                        e.END = s.abapTimestampToDate(e.BUPER + this.monthDays(e.BUPER));
                        e.COLOR = Math.round(e.ALLOCATED_HRS) > Math.round(e.AVAILABLE_HRS) ? r.colorModel().ganttResRed : Math.round(e.ALLOCATED_HRS) === Math.round(e.AVAILABLE_HRS) ? "#e3e3e3" : + e.NON_ALLOCATED_HRS ===+ e.AVAILABLE_HRS ? r.colorModel().ganttResGreen : "#bfe8be";
                        if (o.SELECT_ROW && o.ALLOCATION.find(t => t.BUPER === e.BUPER && t.OBJNR === o.LINK_OBJNR)) {
                            e.LABEL2 = Math.round(o.ALLOCATION.filter(t => t.BUPER === e.BUPER && t.OBJNR === o.LINK_OBJNR).reduce((e, t) => e + t.ALLOC, 0))
                        } else {
                            e.LABEL2 = undefined
                        } e.LABEL = Math.round(e.AVAILABLE_HRS) - Math.round(e.ALLOCATED_HRS);
                        const t = e.ALLOCATED_HRS;
                        e.height = Math.round(Math.round(t) / Math.round(e.AVAILABLE_HRS) * 28);
                        e.height = e.height === 0 ? 1 : e.height;
                        if (e.height > 28) {
                            e.redHeight = 4;
                            e.redPosY = -14;
                            e.height = 28
                        } else {
                            e.redHeight = 1;
                            e.redPosY = 0
                        } e.PosY = 16 - Math.round(e.height / 2);
                        e.MIDDLE = this.fnMiddle(s.abapTimestampToDate(e.BUPER + "01"))
                    }.bind(this))
                }
                o.ID = o.NAME;
                o.IconColor = o.AVAIL_BY_PERIOD && o.AVAIL_BY_PERIOD.find(e => e.redPosY !== 0) ? r.colorModel().ganttResRed : undefined;
                n.push(Object.assign({}, o));
                return n
            }.bind(this), []);
            return n
        },
        getResourceAllocation: function (e) {
            const n = function (e, t) {
                return new Promise(function (n, o) {
                    this._mainModel.callFunction("/actionResPlan", {
                        urlParameters: {
                            action: "res_dyn_table",
                            parameters: e
                        },
                        success: function (o) {
                            const r = JSON.parse(o.actionResPlan.jsonString1);
                            this._oModel.setProperty("/" + e, r);
                            if (o.actionResPlan.jsonString2.length > 0) {
                                const e = JSON.parse(o.actionResPlan.jsonString2);
                                this._oModel.setProperty("/PERIODS_IN_SCOPE", e)
                            }
                            n(t)
                        }.bind(this)
                    })
                }.bind(this))
            }.bind(this);
            Promise.all([
                n("PROJECT_TREE_ALLOCATION"), n("RES_TREE_ALLOCATION", function () {
                    this._oModel.setProperty("/res_rows", this.buildChart(e));
                    this._fragment.setBusy(false);
                    t.getProjHdr(this._mainModel, this._uiModel)
                }.bind(this))
            ]).then(function (e) {
                e.forEach(function (e) {
                    if (e) {
                        e()
                    }
                })
            })
        },
        fnSupply: function (e, t) {
            return + e >+ t ? Math.round(t) : Math.round(e)
        },
        expand: function () {
            this._fragment.expand("utilization", [...Array(30).keys()])
        },
        resAllocations: function (e) {
            const t = this._fragment.getTable();
            const n = t.getSelectedIndex();
            const o = t.getContextByIndex(n).getObject();
            const i = {
                name: o.NAME
            };
            this._oModel.setProperty("/elementDetail", {
                elTitle: o.Type === "PER" ? [o.POST1, " (", o.RES_NAME, ")"].join(" ") : o.ProjId + " " + o.POST1
            });
            if (!this._oAllocDialog) {
                a.load({name: "com.noveco.pmwb.view.f.ganttAllocationDetails", controller: this}).then(function (e) {
                    this._oAllocDialog = e;
                    this._oAllocDialog.setModel(this._oModel);
                    this._oAllocDialog.setModel(this._uiModel, "header");
                    sap.ui.getCore().byId("idAllocationTable").setFixedColumnCount(o.Type === "PER" ? 6 : 5);
                    function t(e) {
                        const t = o.Type === "PER" ? {
                            objnr: o.LINK_OBJNR
                        } : undefined;
                        if (t) {
                            const n = e.find(e => e.OBJNR === t.objnr);
                            if (n) {
                                n.highColor = "Information"
                            }
                            e.forEach(function (e) {
                                e.bkgColor = e.EXCEPTION.length === 0 ? undefined : r.colorModel().ganttOverAllocated;
                                e.bkgColorOverAllocated = o.AVAIL_BY_PERIOD.reduce(function (t, n) {
                                    if (n.LABEL < 0 && e[n.BUPER]) {
                                        t.push(n.BUPER)
                                    }
                                    return t
                                }, [])
                            })
                        }
                        return e.reduce(function (e, t) {
                            return [
                                ... e,
                                Object.entries(t).reduce(function (e, t) {
                                    if (t[1] === 0) {
                                        t[1] = null
                                    }
                                    e[t[0]] = t[1];
                                    return e
                                }, {})
                            ]
                        }, [])
                    }
                    l.loadTable({
                        type: o.Type === "PER" ? "RES_ALLOC_REPORT" : "REPORT_RES_USED",
                        parameter: o.Type === "PER" ? i.name : [
                            ...[o.OBJNR],
                            o.RES_NAME,
                            o.Type
                        ].toString(),
                        rowPath: "/reportRows",
                        skipColumns: [
                            "ARBPL", "ARBPL_NAME", "PLANS_NAME", "WERKS"
                        ],
                        columnOrder: [
                            "ICON",
                            "PSPID",
                            "IDENTIFICATION",
                            "PERSON_NAME",
                            "RES_NAME",
                            "TOTAL"
                        ],
                        hideEmptyFields: true,
                        userTemplate: function (e, t) {
                            return this.resAllocUserTemplate(e, t)
                        }.bind(this),
                        userCode: t
                    }, sap.ui.getCore().byId("idAllocationTable"), this).then(function (e) {
                        this._oModel.setProperty("/dynData", e)
                    }.bind(this));
                    this._oAllocDialog.open()
                }.bind(this))
            }
        },
        closeElementDialog: function () {
            this._oAllocDialog.close();
            this._oAllocDialog.destroy();
            this._oAllocDialog = null
        },
        resAllocUserTemplate: function (e, n) {
            switch (e) {
                case "PSPID":
                    return new sap.m.ObjectIdentifier({
                        title: {
                            path: e
                        },
                        text: {
                            path: "POST1"
                        }
                    }).addStyleClass("noWrap");
                case "IDENTIFICATION":
                    return new sap.m.ObjectIdentifier({
                        title: {
                            path: e
                        },
                        text: {
                            path: "DESCRIPTION"
                        }
                    }).addStyleClass("noWrap");
                case "ICON":
                    return new sap.ui.core.Icon({
                        src: {
                            path: e,
                            formatter: function (e) {
                                return r.treeIcon(e)
                            }
                        },
                        color: {
                            path: "Type",
                            formatter: function (e) {
                                return r.treeIconColor(e)
                            }
                        },
                        width: "30px",
                        visible: true
                    });
                default:
                    return n === "I" ? new u({
                        text: {
                            path: e,
                            formatter: function (e) {
                                if (e) {
                                    const t = sap.ui.core.format.NumberFormat.getFloatInstance({
                                        groupingEnabled: true,
                                        groupingSeparator: ",",
                                        minFractionDigits: 0,
                                        maxFractionDigits: 0,
                                        preserveDecimals: false
                                    });
                                    return t.format(+ e)
                                } else {
                                    return null
                                }
                            }
                        },
                        rowHeight: "51px",
                        backgroundColor: {
                            parts: [
                                {
                                    path: e
                                }, {
                                    path: "bkgColorOverAllocated"
                                }
                            ],
                            formatter: function (t, n) {
                                if (e === "TOTAL") {
                                    return ""
                                }
                                if (t && t !== 0 && n.find(t => t === e)) {
                                    return r.colorModel().ganttOverAllocated
                                }
                                return ""
                            }
                        },
                        textAlign: "End"
                    }) : new sap.m.Label({
                        text: {
                            path: e,
                            type: n === "I" ? t.floatType(0) : new sap.ui.model.type.String,
                            formatter: function (e) {
                                return e
                            }
                        }
                    })
            }
        },
        rowSelectionChange: function (e) {
            const t = this._fragment.getTable();
            const n = t.getSelectedIndex();
            if (n === -1) {
                this._oModel.setProperty("/reportBtn", false);
                return
            }
            this._oModel.setProperty("/reportBtn", true)
        },
        fnTimeConverter: function (e) {
            return o.fnTimeConverter(e)
        },
        capitalize: function (e) {
            return e ? e.toUpperCase() : e
        },
        fnMiddle: function (e) {
            if (! e) {
                return e
            }
            let t = new Date;
            t = new Date(t.setFullYear(e.getFullYear(), e.getMonth(), 15));
            return t
        },
        utilPeriodTooltip: function (e, t, n) {
            return "Required: " + parseFloat(e).toFixed(0) + " " + n + "\n" + "Allocated: " + parseFloat(t).toFixed(0) + " " + n
        }
    })
});
// # sourceMappingURL=ganttUtilizationView.controller.js.map
