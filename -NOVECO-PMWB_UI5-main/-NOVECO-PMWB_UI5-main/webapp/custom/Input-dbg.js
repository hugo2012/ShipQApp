sap.ui.define([
	"sap/m/Input",
	"sap/m/InputBase"
], function (Input, InputBase) {
	"use strict";

	var customInput = Input.extend("customInput", {
		metadata: {
			properties: {
				"backgroundColor": "sap.ui.core.CSSColor",
				"fixRowColor": "sap.ui.core.CSSColor",
				"inputColorMode": "object",
				// "textColor": "sap.ui.core.CSSColor",
				// "rowHeight": "sap.ui.core.CSSSize",
				"showValueHelpIcon": "boolean",
			}
		},
		onBeforeRendering: function () {
			InputBase.prototype.onBeforeRendering.call(this);
		},

		onAfterRendering: function () {
			// make sure that onAfterRendering function in VBox is not overwritten

			if (Input.prototype.onAfterRendering) {
				Input.prototype.onAfterRendering.apply(this, arguments);
			}

			if (this.getShowValueHelpIcon()) {
				var aEndIcons = this.getAggregation("_endIcon") || [],
					oIcon = aEndIcons[0];

				oIcon = this._getValueHelpIcon();
				oIcon.setProperty("visible", true, true);
				oIcon.setVisible(true);
				oIcon.bOutput = "visible";
				this.$().children().children().css("height", "100%");

			}

			if (this.getInputColorMode()) {

				var col = this.getInputColorMode(),
					bgColor;
				if (this.getEditable()) bgColor = col.edit;
				else if (this.$().parentsUntil("table").last().parent()[0].className.indexOf("sapUiTableCtrlFixed") >= 0) bgColor = col.fixed;
				else bgColor = col.normal;

				this.$().css("width", "100%");
				this.$().css("padding", "0");

				this.$().children().css("border", "0");
				this.$().children().css("height", "1.4rem");
				this.$().parentsUntil("td").last().css("padding", "0");

				this.$().css("background-color", bgColor);
				this.$().children().css("background-color", bgColor);
				this.$().children().children().css("background-color", bgColor);
			}
		},
		renderer: {}
	});
	return customInput;
});