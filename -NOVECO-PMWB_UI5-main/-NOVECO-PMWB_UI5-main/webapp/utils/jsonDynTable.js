sap.ui.define([
    "com/noveco/pmwb/utils/Util", "com/noveco/pmwb/custom/Text", "com/noveco/pmwb/custom/Input"
], function (e, t, n) {
    "use strict";
    return {
        loadTable: function (o, r, a, i =[]) {
            const l = o.id ? o.id : o.type,
                s = o.type,
                f = o.parameter || "",
                c = !! o.editable,
                u = o.userTemplate || false,
                d = o.styleField || false,
                p = o.change || null,
                m = o.totDecimal ? o.totDecimal : 0,
                h = o.rowPath ? o.rowPath : "/rows",
                g = o.colPath ? o.colPath : "/cols",
                b = o.hideEmptyFields ? true : false,
                E = o.columnOrder || false,
                y = o.skipColumns || false,
                C = o.userCode || false,
                w = o.feeds,
                D = o.freezColumnsName || false;
            return new Promise(function (L, k) {
                const F = e.oDataModel();
                F.callFunction("/getDynamicTable", {
                    method: "GET",
                    urlParameters: {
                        tableName: s,
                        parameter: f
                    },
                    success: function (s, f) {
                        let F,
                            I;
                        try {
                            F = s.getDynamicTable.jsonString1.length > 0 ? JSON.parse(s.getDynamicTable.jsonString1) : [];
                            I = s.getDynamicTable.jsonString2.length > 0 ? JSON.parse(s.getDynamicTable.jsonString2) : []
                        } catch (e) {
                            k(true);
                            return
                        }
                        if (C) {
                            F = C(F)
                        }
                        if (b) {
                            const e = F.reduce(function (e, t) {
                                return [...new Set(e.concat(Object.keys(t)))]
                            }, []);
                            I = I.filter(t => e.find(e => e === t.field || e === t.FIELD))
                        }
                        if (y) {
                            I = I.filter(e => !y.find(t => t === e.field || t === e.FIELD))
                        }
                        if (E) {
                            const e = I.filter(e => E.find(t => t === e.field || t === e.FIELD));
                            const t = I.filter(t => ! e.find(e => e.field && e.field === t.field || e.FIELD && e.FIELD === t.FIELD));
                            I = [
                                ... e,
                                ... t
                            ]
                        }
                        if (d && F) {
                            F.forEach(function (e) {
                                if (e[d] && e[d].length !== 0) {
                                    e[d].forEach(t => {
                                        function n(e) {
                                            const t = atob(e);
                                            let n = "";
                                            for (let e = 0; e < t.length; e++) {
                                                const o = t.charCodeAt(e).toString(16);
                                                n += o.length === 2 ? o : "0" + o
                                            }
                                            return n.toUpperCase()
                                        }
                                        if (t.fieldname) {
                                            e["style_" + t.fieldname.toLowerCase()] = n(t.style)
                                        } else {
                                            e["STYLE_" + t.FIELDNAME] = n(t.STYLE)
                                        }
                                    })
                                }
                            })
                        }
                        if (r && ! r.getBinding("rows")) {
                            r.bindRows({
                                path: h,
                                parameters: {
                                    arrayNames: ["nodes"],
                                    numberOfExpandedLevels: 1
                                }
                            })
                        }
                        if (i.length > 0) {
                            F = F.map(function (e) {
                                const t = i.find(t => t.field === e.kpi || t.FIELD === e.kpi);
                                if (t) {
                                    e.negColor = t.negColor;
                                    e.posColor = t.posColor;
                                    e.bkgPosColor = t.bkgPosColor;
                                    e.bkgNegColor = t.bkgNegColor
                                }
                                return e
                            })
                        }
                        a._oModel.setProperty(h, F);
                        a._oModel.setProperty(g, I);
                        if (D) {
                            const e = I.findIndex(e => D === e.field || D === e.FIELD) + 1;
                            if (e) {
                                r.setFixedColumnCount(e)
                            }
                        }
                        if (r && ! r.getBinding("columns")) {
                            r.bindColumns({
                                path: g,
                                factory: (o, r) => {
                                    const a = r.getObject();
                                    const i = a.field || a.FIELD;
                                    const s = i;
                                    const f = a.width || a.WIDTH;
                                    const d = a.label || a.LABEL;
                                    const h = i;
                                    const g = a.fieldType || a.FIELD_TYPE;
                                    const b = !!(c && h.indexOf("per") === 0);
                                    const E = b ? new n({
                                        value: {
                                            path: h,
                                            type: e.floatType(2)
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
                                                    path: "style_" + h
                                                }
                                            ],
                                            formatter: function (e, t) {
                                                return e && t === "00080000" ? true : false
                                            }
                                        },
                                        change: p,
                                        textAlign: "End"
                                    }).attachBrowserEvent("keydown", function (e) {}) : new t({
                                        text: {
                                            path: h,
                                            type: g === "I" ? e.floatType(m) : new sap.ui.model.type.String
                                        },
                                        wrapping: false,
                                        backgroundColor: {
                                            parts: [
                                                {
                                                    path: h
                                                }, {
                                                    path: "bkgNegColor"
                                                }, {
                                                    path: "bkgPosColor"
                                                }
                                            ],
                                            formatter: function (e, t, n) {
                                                if (! e) {
                                                    return ""
                                                }
                                                if ((t || n) && h !== "kpi") {
                                                    return + e < 0 ? t : n
                                                }
                                                return ""
                                            }
                                        },
                                        textColor: {
                                            parts: [
                                                {
                                                    path: h
                                                }, {
                                                    path: "negColor"
                                                }, {
                                                    path: "posColor"
                                                }
                                            ],
                                            formatter: function (e, t, n) {
                                                if (! e) {
                                                    return ""
                                                }
                                                if ((t || n) && h !== "kpi") {
                                                    return + e < 0 ? t : n
                                                }
                                                return ""
                                            }
                                        },
                                        rowHeight: "26px",
                                        textAlign: g === "I" ? "End" : "Begin"
                                    });
                                    return new sap.ui.table.Column(l + s, {
                                        visible: true,
                                        grouped: false,
                                        sorted: false,
                                        sortProperty: false,
                                        filterProperty: false,
                                        showFilterMenuEntry: false,
                                        showSortMenuEntry: false,
                                        width: f,
                                        autoResizable: true,
                                        label: new sap.m.Label(
                                            {text: d}
                                        ),
                                        template: u ? u(h, g) : E,
                                        hAlign: g === "I" ? "End" : "Begin"
                                    })
                                }
                            })
                        }
                        e.setBusyTabPanel(false);
                        const P = o.no_chart ? {
                            tableRows: F,
                            tableCols: I
                        } : this.makeChartData(F, I, w);
                        L(P)
                    }.bind(this),
                    error: function (t) {
                        e.setBusyTabPanel(false);
                        k(true)
                    }
                })
            }.bind(this))
        },
        makeChartData: function (e, t, n) {
            const o = [];
            const r = [];
            if (n) {
                n.forEach(e => r.push({
                    name: e,
                    value: "{ path: '" + e + "', formater: '.formatFloat'}"
                }))
            }
            const a = e.reduce((e, a) => {
                o.push(a.kpi);
                if (! n) {
                    r.push({
                        name: a.kpi,
                        value: "{ path: '" + a.kpi + "', formater: '.formatFloat'}"
                    })
                }
                Object.keys(a).forEach(function (n) {
                    if (n.indexOf("per") === 0 && n.indexOf("per00000") !== 0 || n.indexOf("PER") === 0 && n.indexOf("PER00000") !== 0) {
                        if (t.find(e => e.field === n || e.FIELD === n)) {
                            e.push({
                                [a.kpi]: a[n],
                                period: t.find(e => e.field === n || e.FIELD === n).label,
                                fieldName: n
                            })
                        }
                    }
                });
                return e
            }, []).sort(function e(t, n) {
                if (t.fieldName<n.fieldName){return-1}if(t.fieldName>n.fieldName) {
                    return 1
                }
                return 0
            });
            return {
                chart_data: a,
                feedList: o,
                measuresList: r,
                tableRows: e,
                tableCols: t
            }
        }
    }
});
// # sourceMappingURL=jsonDynTable.js.map
