sap.ui.define([
	"jquery.sap.global"
], function (jQuery) {
	"use strict";

	var sViewerPath = "/sap/bc/ui5_ui5/rb0g/ca_uib20_mob/libs/pdfjs/web/viewer.html";

	return {
		render: function (oRm, oControl) {
			oRm.write("<div");
			oRm.addClass("sapMPDFViewerLoading");
			oRm.writeControlData(oControl);
			oRm.addStyle("padding-top", "1rem");
			oRm.addStyle("width", oControl._getRenderWidth());
			oRm.addStyle("height", oControl._getRenderHeight());
			oRm.writeStyles();
			oRm.writeClasses();
			this._writeAccessibilityTags(oRm, oControl);
			oRm.write(">");
			this._renderPdfContent(oRm, oControl);
			oRm.write("</div>");
		},
		_writeAccessibilityTags: function (oRm, oControl) {
			oRm.writeAttribute("role", "document");
			oRm.writeAttribute("aria-label", oControl._getLibraryResourceBundle().getText("PDF_VIEWER_ACCESSIBILITY_LABEL"));
		},
		_renderPdfContent: function (oRm, oControl) {
			oRm.write("<iframe");
			oRm.addClass("sapMPDFViewerContent");
			oRm.writeClasses();
			oRm.writeAttribute("src", sViewerPath + "?file=" + oControl.getSource());
			oRm.write(">");
			oRm.write("</iframe>");
		}
	};
}, true);