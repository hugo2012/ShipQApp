sap.ui.define(["sap/ui/table/TreeTable"], function (e) {
    "use strict";
    var t = e.extend("com.noveco.pmwb.custom.TreeTable", {
        renderer: function (t, n) {
            e.getMetadata().getRenderer().render(t, n)
        },
        init: function () {
            com.noveco.pmwb.custom.TreeTable = sap.ui.core.Renderer.extend(sap.ui.table.TreeTable);
            com.noveco.pmwb.custom.extensions = sap.ui.core.Renderer.extend(sap.ui.table.extensions);
            com.noveco.pmwb.custom.extensions.KeyboardDelegate = sap.ui.core.Renderer.extend(sap.ui.table.extensions.KeyboardDelegate);
            com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsaptabnext = function (e) {
                if (event.target.localName === "td") {
                    $(event.target).next().focus()
                } else {
                    var t = $(event.target).parentsUntil("tr");
                    var n = t.length;
                    var o = t[t.length - 1];
                    $(o).next().focus()
                }
            };
            com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsapright = function (e) {
                if (event.target.localName === "input" && event.target.selectionStart === event.target.value.length) {
                    var t = $(event.target).parentsUntil("tr");
                    var n = t.length;
                    var o = t[t.length - 1];
                    $(o).next().focus()
                }
            };
            com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsaptabprevious = function (e) {
                if (event.target.localName === "td") {
                    $(event.target).prev().focus()
                } else {
                    var t = $(event.target).parentsUntil("tr");
                    var n = t.length;
                    var o = t[t.length - 1];
                    $(o).prev().focus()
                }
            };
            com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsapleft = function (e) {
                if (event.target.localName === "input" && event.target.selectionEnd === 0) {
                    var t = $(event.target).parentsUntil("tr");
                    var n = t.length;
                    var o = t[t.length - 1];
                    $(o).prev().focus()
                }
            };
            com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsapup = function (e) {
                if (event.target.localName === "input" && event.target.selectionEnd === 0) {
                    var t = $(event.target).parentsUntil("tbody");
                    var n = t[t.length - 1];
                    var o = t[t.length - 2];
                    var a = $(n).prev().children()[o.cellIndex];
                    $(a).focus()
                }
            };
            com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsapdown = function (e) {
                if (event.target.localName === "input" && event.target.selectionStart === event.target.value.length) {
                    var t = $(event.target).parentsUntil("tbody");
                    var n = t[t.length - 1];
                    var o = t[t.length - 2];
                    var a = $(n).next().children()[o.cellIndex];
                    $(a).focus()
                }
            };
            com.noveco.pmwb.custom.TreeTable.prototype.init.call(this)
        }
    });
    return t
});
// # sourceMappingURL=TreeTable.js.map
