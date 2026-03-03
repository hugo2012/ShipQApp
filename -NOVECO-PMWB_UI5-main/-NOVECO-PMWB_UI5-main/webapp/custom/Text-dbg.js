sap.ui.define([
  "sap/m/Text"
], function (Text) {
  "use strict";

  return Text.extend("customText", {
    metadata: {
      properties: {
        "backgroundColor": "sap.ui.core.CSSColor",
        "inputColorMode": "object",
        "textColor": "sap.ui.core.CSSColor",
        "rowHeight": "sap.ui.core.CSSSize"
      }
    },
    onAfterRendering: function () {
      // make sure that onAfterRendering function in VBox is not overwritten
      if (Text.prototype.onAfterRendering) {
        Text.prototype.onAfterRendering.apply(this, arguments);
      }

      if (this.getBackgroundColor() || this.getBackgroundColor() === "") {
        this.$().css("background-color", this.getBackgroundColor());
        this.$().css("width", "100%");
        this.$().css("padding", "0 .5rem");
        if (this.getRowHeight()) {
          this.$().css("height", this.getRowHeight());
          this.$().css("line-height", this.getRowHeight());
        }
        this.$().parent().css("padding", "0");

      }
      if (this.getTextColor()) {
        this.$().css("color", this.getTextColor());
      }
    },
    renderer: {}
  });
});