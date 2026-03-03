sap.ui.define([
    "com/noveco/pmwb/controller/baseController",
    "sap/ui/model/Filter",
    "sap/ui/table/Column",
    "com/noveco/pmwb/utils/Util",
    "sap/ui/core/Fragment",
    "../utils/persoUtils",
    "../utils/constParam"
], function (e, t, s, o, n, i, a) {
    "use strict";
    return e.extend("com.noveco.pmwb.controller.LineItems", {
        onInit: function () {
            sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
            sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
            sap.ui.getCore().getEventBus().subscribe("ProjectReset", "Open", this.onOpenNew, this);
            sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);
            var e = this.getView();
            var t = this.getOwnerComponent().getModel("mainModel");
            t.getMetaModel().loaded().then(function () {
                e.setModel(t.getMetaModel(), "meta")
            });
            this._oModel = new sap.ui.model.json.JSONModel;
            e.setModel(this._oModel);
            this.byId("idTableLineItems").bindRows({
                path: "/rows",
                parameters: {
                    arrayNames: ["nodes"]
                }
            })
        },
        onExit: function () {
            sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
            sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
            sap.ui.getCore().getEventBus().unsubscribe("ProjectReset", "Open", this.onOpenNew, this);
            sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this)
        },
        onReset: function () {
            var e = ["columns"];
            o.resetModel(this._oModel, e)
        },
        onOpenNew: function () {
            this._oModel.oData["profiles"] = o.getTableVariants("FCAS");
            var e = this.getOwnerComponent().getModel("mainModel");
            var s = [];
            s.push(new t("TableName", sap.ui.model.FilterOperator.EQ, "FCAS"));
            e.read("/ColumnSet", {
                filters: s,
                success: function (e) {
                    var t = o.sortColumns(e.results);
                    this.setTableColumns(t, "idTableLineItems", "NOVECO.UI5_PMWB_SRV.LineItems", "columns", this.byId("idTableLineItems"));
                    o.defaultProfile("idVarianTreeTable", t[0].Variant, this)
                }.bind(this),
                error: function () {}.bind(this)
            })
        },
        setTableColumns: function (e, t, s, n, i, a) {
            var r = {
                oData: e,
                oModel: this._oModel,
                tableId: t,
                metaTable: s,
                columnDataPath: n,
                oTable: i,
                bSave: a
            };
            o.setTableColumns(r, this.columnFactory.bind(this), this)
        },
        onOpenPopover: function (e) {
            i.onOpenPopover(e, this)
        },
        onSelectProfile: function (e) {
            var t = e;
            this.getOwnerComponent().getModel("mainModel").callFunction("/getProfile", {
                method: "GET",
                urlParameters: {
                    report: "/NOVECO/EPM_WORKBENCH",
                    handle: "FCAS",
                    variant: t
                },
                success: function (e, t) {
                    var s = o.sortColumns(e.results);
                    this.setTableColumns(s, "idTableLineItems", "NOVECO.UI5_PMWB_SRV.LineItems", "columns", this.byId("idTableLineItems"));
                    o.setFreezColumn(this.byId("idTableLineItems"), s)
                }.bind(this),
                error: function (e) {}
            })
        },
        onTreeRowSelected: function (e, t, s) {
            if (! s || ! o.navigationCheck("TAB_FCST_LINE_ITMS")) {
                return
            }
            this.fillTable()
        },
        onIconTabBarSelect: function (e, t, s) {
            if (! s || ! o.navigationCheck("TAB_FCST_LINE_ITMS")) {
                return
            }
            o.setGlobalVar("T1-ACTIVETAB", "TAB_FCST_LINE_ITMS", this.getOwnerComponent().getModel("mainModel"));
            this.fillTable()
        },
        fillTable: function () {
            var e = this.getOwnerComponent().getModel("mainModel");
            var s = [];
            s.push(new t("Pspid", sap.ui.model.FilterOperator.EQ, o.getProjectId()));
            s.push(new t("Objnr", sap.ui.model.FilterOperator.EQ, o.getObjnr()));
            e.read("/LineItemsSet", {
                filters: s,
                success: function (e) {
                    this._oModel.setProperty("/oData", e.results.slice());
                    var t = ["Posid"];
                    this._oModel.setProperty("/rows", {
                        nodes: o.doGroup1(t, this._oModel.oData.oData, this._oModel.oData.columns)
                    });
                    o.setBusyTabPanel(false)
                }.bind(this),
                error: function () {}.bind(this)
            })
        },
        onButtonPressed: function () {
            var e = this.byId("idTableLineItems");
            e.getColumns().map(function (t, s) {
                e.autoResizeColumn(s)
            })
        },
        onPersoButtonPressed: function (e) {
            this["_oTPC" + "idTableLineItems"].openDialog(i.get_oTPC_dialog_params())
        },
        onPersoRestore: function (e) {
            var t = "idTableLineItems";
            var s = this["_oTPC" + t];
            var o = a.persoHandle.call(this, t);
            s.getPersoService().delPersData();
            s.getPersoService().selectProfile(this._oModel.oData[o.colPath].find(e => e.TableName === o.handle).Variant, o, this)
        },
        columnFactory: function (e, t, s, n) {
            var i = s.name;
            var a = s.type;
            var r = s["sap:label"];
            var l = s["sap:semantics"];
            var u = s["sap:visible"] !== "false" && ! t;
            var c = s.maxLength;
            var d = "5rem";
            c = c ? parseInt(c, 10) : 10;
            switch (a) {
                case "Edm.String":
                    if (i === "Description") 
                        d = "20rem";
                     else if (c >= 15) {
                        d = "11rem"
                    } else if (c >= 7) {
                        d = "9rem"
                    } else if (c >= 6) {
                        d = "5rem"
                    } else {
                        d = "3rem"
                    }
                    break;
                case "Edm.Boolean": d = "3em";
                    break;
                default: d = "7em";
                    break
            }
            var m = new sap.ui.core.CustomData({key: "keynoveco", writeToDom: true, value: "test"});
            var p = new sap.m.Text({
                text: {
                    path: i,
                    type: a.indexOf("Decimal") >= 0 ? o.floatType(2) : new sap.ui.model.type.String
                },
                wrapping: false
            });
            var b = function (e, t) {
                var s = e.getSource().getText();
                var n;
                var i = "lineitems";
                var a = e.getSource().getParent().getBindingContext().getObject();
                switch (t) {
                    case "ActName":
                    case "Posid": o.navigateTreeByPosid(s);
                        break;
                    default:
                        var r = [a.Objnr, a.Kstar, t, "lineitems"].toString();
                        e.getSource().getModel("mainModel").callFunction("/backendfunction", {
                            method: "GET",
                            urlParameters: {
                                Action: "DRILDOWN",
                                Name: "DRILDOWN",
                                Value: r
                            },
                            success: function (e, t) {
                                if (e.results[0].Value) {
                                    n = o.getHostUrl() + r + ";L_CTRL-LOW=" + i;
                                    sap.m.URLHelper.redirect(n, true)
                                }
                            }.bind(this),
                            error: function (e) {}
                        });
                        break
                }
            }.bind(this);
            var h = new sap.m.Link({
                text: {
                    path: i,
                    type: i === "Posid" || i === "ActName" ? new sap.ui.model.type.String : o.floatType(2)
                },
                enabled: {
                    path: "Posid",
                    formatter: function (e) {
                        return ! e || i === "Posid" ? true : false
                    }
                },
                emphasized: i === "Posid" ? true : false,
                press: function (e) {
                    b(e, i)
                }
            }).addStyleClass("hyperLinkColor");
            var f = function (e) {
                if (i === "CostActualMe" || i === "CostActualTd" || i === "CostActual" || i === "CommitmentsMe" || i === "CommitmentsTd" || i === "Commitments") {
                    return true
                } else {
                    return false
                }
            };
            return new sap.ui.table.Column(n, {
                visible: u,
                grouped: false,
                sorted: false,
                sortProperty: false,
                filterProperty: false,
                showFilterMenuEntry: false,
                showSortMenuEntry: false,
                width: d,
                autoResizable: true,
                label: new sap.m.Label(
                    {text: r}
                ),
                template: f(i) || i === "Posid" || i === "ActName" ? h : p,
                hAlign: a && a.indexOf("Decimal") >= 0 ? "End" : "Begin"
            })
        }
    })
});
// # sourceMappingURL=LineItems.controller.js.map
