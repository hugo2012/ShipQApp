sap.ui.define([
	"./library",
	"sap/base/Log",
	"sap/ui/core/Control",
	"sap/ui/thirdparty/jquery"
], function (
	library,
	Log,
	Control,
	jQuery
) {
	"use strict";

	var PDFViewer = Control.extend("com.bosch.uib.rb0g.uib_central_ui.control.PDFViewer", {
		metadata: {
			library: "com.bosch.uib.rb0g.uib_central_ui.control",
			properties: {
				height: {
					type: "sap.ui.core.CSSSize",
					group: "Dimension",
					defaultValue: "100%"
				},
				width: {
					type: "sap.ui.core.CSSSize",
					group: "Dimension",
					defaultValue: "100%"
				},
				source: {
					type: "sap.ui.core.URI",
					group: "Misc",
					defaultValue: null
				}
			},
			events: {
				loaded: {}
			}
		}

	});

	PDFViewer.prototype._getRenderWidth = function () {
		return "100%";
	};

	PDFViewer.prototype._getRenderHeight = function () {
		return this.getHeight();
	};

	PDFViewer.prototype.setWidth = function (sWidth) {
		this.setProperty("width", sWidth, true);
		var oDomRef = this.$();
		if (oDomRef === null) {
			return this;
		}

		oDomRef.css("width", this._getRenderWidth());
		return this;
	};

	PDFViewer.prototype.setHeight = function (sHeight) {
		this.setProperty("height", sHeight, true);
		var oDomRef = this.$();
		if (oDomRef === null) {
			return this;
		}

		oDomRef.css("height", this._getRenderHeight());
		return this;
	};

	PDFViewer.prototype.onAfterRendering = function () {
		var fnInitIframeElement = function () {
			var oIframeElement = this._getIframeDOMElement();
			oIframeElement.on("load", this._onLoadListener.bind(this));
		}.bind(this);

		try {
			this.setBusy(true);
			fnInitIframeElement();
		} catch (error) {
			this.setBusy(false);
		}
	};

	PDFViewer.prototype._getLibraryResourceBundle = function () {
		return sap.ui.getCore().getLibraryResourceBundle("sap.m");
	};

	PDFViewer.prototype._getIframeDOMElement = function () {
		var oIframeElement = this.$().find("iframe");
		if (oIframeElement.length === 0) {
			throw Error("Underlying iframe was not found in DOM.");
		}
		if (oIframeElement.length > 1) {
			Log.fatal("Initialization of iframe fails. Reason: the control somehow renders multiple iframes");
		}
		return oIframeElement;
	};

	PDFViewer.prototype._fireLoadedEvent = function () {
		this.setBusy(false);
		try {
			var oIframeElement = this._getIframeDOMElement();
			oIframeElement.prevObject.removeClass("sapMPDFViewerLoading");
		} catch (error) {
			Log.fatal(false, "Iframe not founded in loaded event.");
			Log.fatal(false, error.message);
		}
		this.fireEvent("loaded");
	};

	PDFViewer.prototype._onLoadListener = function (oEvent) {
		try {
			this._fireLoadedEvent();
		} catch (error) {
			Log.fatal(false, "Fatal error during the handling of load event happened.");
			Log.fatal(false, error.message);
		}
	};

	return PDFViewer;
});