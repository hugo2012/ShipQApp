sap.ui.define([
    "sap/m/MessageToast", "sap/ui/export/Spreadsheet"
], function (e, t, n) {
    "use strict";
    return {
        exportTable: function (e, t) {
            if (! e) 
                return;
            
            var n = ["ColumnName", "field"];
            var i,
                r,
                a,
                g;
            var s = e.getBinding().getPath();
            var o = function (e) {
                return e.reduce(function (e, t) {
                    if (t.getVisible()) {
                        var i = t.getBindingContext().getObject()[n[0]] || t.getBindingContext().getObject()[n[1]];
                        var r = t.getAggregation("template").getBindingInfo("text");
                        if (r && r.parts) {
                            r = r.parts[0]
                        }
                        var a = r && r.type && r.type.sName === "Float" ? "number" : "string";
                        e.push({label: t.getLabel().getProperty("text"), property: i, type: a, scale: 0})
                    }
                    return e
                }.bind(this), [])
            };
            i = o(e.getColumns());
            var d = function (e) {
                return e.reduce(function (e, t) {
                    e.push(t);
                    if (t.nodes) 
                        e = e.concat(d(t.nodes));
                    
                    return e
                }, [])
            }.bind(this);
            if (e.isTreeBinding()) {
                var l = e.getBinding().getModel().getData()[s.slice(1)];
                if (Array.isArray(l)) 
                    r = d(e.getBinding().getModel().getData()[s.slice(1)]);
                 else 
                    r = d(e.getBinding().getModel().getData()[s.slice(1)].nodes)
                
            } else 
                r = e.getBinding().getModel().getData()[s.slice(1)];
             a = {
                workbook: {
                    columns: i
                },
                fileName: t + ".xlsx",
                dataSource: r
            };
            g = new sap.ui.export.Spreadsheet(a);
            g.build().then(function () {}). finally(g.destroy())
        }
    }
});
// # sourceMappingURL=exportFile.js.map
