sap.ui.define([
  "sap/m/Label"
], function (Label) {
  "use strict";

  return Label.extend("customText", {
    metadata: {
      properties: {
        "backgroundColor": "sap.ui.core.CSSColor",
        "textColor": "sap.ui.core.CSSColor",
        "disabled": { type: "boolean", defaultValue: false },
      }
    },
    onAfterRendering: function () {
      // make sure that onAfterRendering function in VBox is not overwritten
      if (Label.prototype.onAfterRendering) {
        Label.prototype.onAfterRendering.apply(this, arguments);
      }

      if (this.getBackgroundColor() || this.getBackgroundColor() === "") {
        this.$().css("background-color", this.getBackgroundColor());
        this.$().css("width", "100%");
        this.$().css("padding", "0 .5rem");
        // if (this.getRowHeight()) {
        //   this.$().css("height", this.getRowHeight());
        //   this.$().css("line-height", this.getRowHeight());
        // }
        this.$().parent().css("padding", "0");

      }
      if (this.getTextColor()) {
        this.$().css("color", this.getTextColor());
      }
      if (this.getDisabled()) {
        this.$().css("color", "#a3a3a3");
      }
    },
    renderer: {}
  });
});