sap.ui.define(["sap/m/Label"], function (e) {
    "use strict";
    return e.extend("customText", {
        metadata: {
            properties: {
                backgroundColor: "sap.ui.core.CSSColor",
                textColor: "sap.ui.core.CSSColor",
                disabled: {
                    type: "boolean",
                    defaultValue: false
                }
            }
        },
        onAfterRendering: function () {
            if (e.prototype.onAfterRendering) {
                e.prototype.onAfterRendering.apply(this, arguments)
            }
            if (this.getBackgroundColor() || this.getBackgroundColor() === "") {
                this.$().css("background-color", this.getBackgroundColor());
                this.$().css("width", "100%");
                this.$().css("padding", "0 .5rem");
                this.$().parent().css("padding", "0")
            }
            if (this.getTextColor()) {
                this.$().css("color", this.getTextColor())
            }
            if (this.getDisabled()) {
                this.$().css("color", "#a3a3a3")
            }
        },
        renderer: {}
    })
});
// # sourceMappingURL=Label.js.map
