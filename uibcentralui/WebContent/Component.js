sap.ui.define([
	"sap/ui/core/UIComponent",
	"com/bosch/uib/rb0g/uib_central_ui/util/Configuration",
	"com/bosch/uib/rb0g/uib_central_ui/util/NavigationHandler"
], function (UIComponent, Configuration, NavigationHandler) {
	"use strict";

	return UIComponent.extend("com.bosch.uib.rb0g.uib_central_ui.Component", {
		metadata: {
			manifest: "json"
		},

		/**
		 * The component is initialized by UI5 automatically during the startup of the app and calls the init method once.
		 * @public
		 * @override
		 */
		init: function () {
			// call the base component's init function
			UIComponent.prototype.init.apply(this, arguments);

			// enable routing
			this.getRouter().initialize();

			// set the device model
			this.setModel(Configuration.fnCreateDeviceModel(), "device");

			// set the config model
			this.setModel(Configuration.fnCreateConfigModel(this.oComponentData.startupParameters), "config");

			// control navigation to internal pages
			NavigationHandler.fnInitializeNavigationHandler(this.getRouter());
		}
	});
});