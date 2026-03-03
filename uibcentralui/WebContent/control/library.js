sap.ui.define([
	"sap/ui/core/library",
	"sap/ui/thirdparty/jquery"
], function (
	Control,
	jQuery
) {
	"use strict";

	sap.ui.getCore().initLibrary({
		name: "com.bosch.uib.rb0g.uib_central_ui.control",
		version: "0.0.1",
		noLibraryCSS: true,
		dependencies: ["sap.ui.core"],
		controls: [
			"com.bosch.uib.rb0g.uib_central_ui.control.PDFViewer"
		]
	});

	return com.bosch.uib.rb0g.uib_central_ui.control;
});