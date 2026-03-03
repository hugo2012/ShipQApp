sap.ui.define([
    "sap/ui/table/Table", "sap/ui/table/TableRenderer"
], function (e, t) {
    "use strict";
    var n = e.extend("com.noveco.pmwb.custom.uiTable", {
        renderer: {},
        init: function () {
            com.noveco.pmwb.custom.extensions = sap.ui.core.Renderer.extend(sap.ui.table.extensions);
            if (sap.ui.table.extensions) 
                com.noveco.pmwb.custom.extensions.KeyboardDelegate = sap.ui.core.Renderer.extend(sap.ui.table.extensions.KeyboardDelegate);
             else 
                com.noveco.pmwb.custom.extensions.KeyboardDelegate = sap.ui.core.Renderer.extend(sap.ui.table.TableKeyboardDelegate2);
            
            com.noveco.pmwb.custom.TablePersoController = sap.ui.core.Renderer.extend(sap.ui.table.TablePersoController);
            com.noveco.pmwb.custom.TablePersoController.prototype._manageTableEventHandlers = function (e, t) {
                this._aTableEvents.push("columnFreeze");
                for (var n = 0, o = this._aTableEvents.length; n < o; n++) {
                    var a = e[t ? "attachEvent" : "detachEvent"];
                    a.apply(e, [this._aTableEvents[n], this._tableEventHandler, this])
                }
            };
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
            com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsapright = function (e) {
                if (event.target.localName === "input" && event.target.selectionStart === event.target.value.length) {
                    var t = $(event.target).parentsUntil("tr");
                    var n = t.length;
                    var o = t[t.length - 1];
                    $(o).next().focus()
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
                if (event.target.localName === "input") {
                    var t = $(event.target).parentsUntil("tbody");
                    var n = t[t.length - 1];
                    var o = t[t.length - 2];
                    var a = $(n).prev().children()[o.cellIndex];
                    $(a).focus()
                }
            };
            com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsapdown = function (e) {
                if (event.target.localName === "input") {
                    var t = $(event.target).parentsUntil("tbody");
                    var n = t[t.length - 1];
                    var o = t[t.length - 2];
                    var a = $(n).next().children()[o.cellIndex];
                    $(a).focus()
                }
            };
            if (e.prototype.init) 
                e.prototype.init.call(this)
            
        }
    });
    return n
});

