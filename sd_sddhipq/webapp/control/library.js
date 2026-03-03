sap.ui.define([
	"sap/ui/core/library",
	"sap/ui/thirdparty/jquery"
], function (
	Control,
	jQuery
) {
	"use strict";

	sap.ui.getCore().initLibrary({
		name: "com.bosch.sd.shipq.control",
		version: "0.0.1",
		noLibraryCSS: true,
		dependencies: ["sap.ui.core"],
		controls: [
			"com.bosch.sd.shipq.control.PDFViewer"
		]
	});

	return com.bosch.sd.shipq.control;
});