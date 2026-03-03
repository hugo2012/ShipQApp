sap.ui.define([], function () {
    "use strict";
    var e;
    var t;
    return {
        defaultProfile: function (e, t, r) {
            if (typeof e !== "object") 
                e = r.byId(e);
            
            e.addCustomData(new sap.ui.core.CustomData({key: "profile", value: t}))
        },
        sortColumns: function (e) {
            return e.sort(function (e, t) {
                if (e.Visible === "X") 
                    return 1;
                
                if (t.Visible === "X") 
                    return -1;
                
                return parseFloat(e.ColumnOrder) - parseFloat(t.ColumnOrder)
            })
        },
        PersoService: function (e, t, r) {
            var n = {
                changePersoData: function (e) {
                    r = JSON.stringify(e);
                    var t = jQuery.Deferred();
                    t.resolve(e);
                    return t.promise()
                },
                selectProfile: function (e, r, n) {
                    var a = e;
                    var o = t.actionModel ? t.actionModel : t;
                    var i;
                    o.callFunction("/getProfile", {
                        method: "GET",
                        urlParameters: {
                            report: "/NOVECO/EPM_WORKBENCH",
                            handle: r.handle,
                            variant: a
                        },
                        success: function (e, a) {
                            t.oTable.getModel().setProperty("/" + r.colPath, this.sortColumns(e.results));
                            n.setTableColumns(e.results, r.tabId, r.metaData, r.colPath, n.byId(r.tabId));
                            if (n.applyFilter) 
                                n.applyFilter(e.results)
                            
                        }.bind(this),
                        error: function (e) {}
                    })
                }.bind(this),
                getPersData: function () {
                    var e = jQuery.Deferred();
                    var t = r || "{}";
                    var n = JSON.parse(t);
                    e.resolve(n);
                    return e.promise()
                }.bind(this),
                setPersData: function (r) {
                    var n = jQuery.Deferred();
                    if (t.oTable && t.oTable.getFixedColumnCount() > 0) {
                        r.fixColCount = t.oTable.getFixedColumnCount()
                    }
                    var a = JSON.stringify(r, null, 4);
                    var o = {
                        Command: "PUT",
                        Control_id: e,
                        Value: a
                    };
                    var i = t.actionModel ? t.actionModel : t;
                    i.callFunction("/appperso", {
                        method: "GET",
                        urlParameters: o,
                        success: function (e, t) {}.bind(this),
                        error: function (e) {}
                    });
                    n.resolve();
                    return n.promise()
                }.bind(this),
                delPersData: function () {
                    var n = jQuery.Deferred();
                    r = "";
                    var a = {
                        Command: "DEL",
                        Control_id: e,
                        Value: ""
                    };
                    var o = t.actionModel ? t.actionModel : t;
                    o.callFunction("/appperso", {
                        method: "GET",
                        urlParameters: a,
                        success: function (e, t) {}.bind(this),
                        error: function (e) {}
                    });
                    n.resolve();
                    return n.promise()
                }.bind(this)
            };
            return n
        },
        onOpenPopover: function (e, t, r) {
            var n = "popover" + e.getParameter("id").match(/[\w\d]*$/)[0];
            var a = e.getSource();
            var n = "_" + e.getSource().getId().replace(/_/g, "").replace(/-/g, "");
            var o = a.getCustomData().find(e => e.getKey() === "profile");
            var i = sap.ui.require("sap/ui/core/Fragment");
            var l = sap.ui.require("com/noveco/pmwb/utils/constParam");
            if (! t[n]) {
                i.load({id: n, name: "com.noveco.pmwb.view.f.tableProfile", controller: t}).then(function (e) {
                    e.getContent()[0].attachSelect(function (e) {
                        var r = e.getParameter("listItem").getBindingContext().getObject().Variant;
                        var i = a.getParent().data("tableId");
                        var s = t["_oTPC" + i];
                        var u = l.persoHandle.call(t, i);
                        s.getPersoService().selectProfile(r, u, t);
                        o.setValue(r);
                        t[n].close()
                    }.bind(this));
                    t[n] = e;
                    t.getView().addDependent(t[n]);
                    var i = t[n].getContent()[0];
                    if (r) 
                        i.getBinding("items").filter(r);
                    
                    if (o) 
                        i.setSelectedItem(i.getItems().find(e => e.getTitle() === o.getValue()));
                    
                    t[n].openBy(a)
                }.bind(t))
            } else {
                if (t[n].isOpen()) {
                    t[n].close()
                } else {
                    t[n].openBy(a);
                    if (r) 
                        t[n].getContent()[0].getBinding("items").filter(r);
                    
                    var s = t[n].getContent()[0];
                    if (o) 
                        s.setSelectedItem(s.getItems().find(e => e.getTitle() === o.getValue()))
                    
                }
            }
        },
        get_oTPC_dialog_params: function () {
            return {contentWidth: "600px"}
        },
        setAbapToUiTableSetings: function (r, n) {
            switch (r) {
                case "columns": t = n;
                    break;
                case "variants": n = n.sort(function (e, t) {
                        if (e.Variant < t.Variant) 
                            return -1;
                         else 
                            return 1
                        
                    });
                    e = n;
                    break
            }
        },
        getTableVariants: function (t) {
            if (! t) 
                return e;
            
            return e.filter(function (e) {
                return e.Handle === t
            })
        }
    }
});
// # sourceMappingURL=persoUtils.js.map
