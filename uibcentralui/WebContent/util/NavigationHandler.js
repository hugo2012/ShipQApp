sap.ui.define([
	"com/bosch/uib/rb0g/uib_central_ui/util/Configuration"
], function (Configuration) {
	"use strict";

	var _oRouter = null;

	return {
		_NOT_FOUND_VIEW: "notFound",
		_DYNAMIC_TEXT_TARGET: "#WorkflowTask-displayDynamicText",
		_DYNAMIC_TEXT_VIEW: "dynamicText",

		fnInitializeNavigationHandler: function (oRouter) {
			_oRouter = oRouter;
			var sCurrentUrl = window.location.href;
			if (sCurrentUrl.indexOf(this._DYNAMIC_TEXT_TARGET) !== -1) {
				this._navigateToDynamicText();
			}
		},
		_navigateToDynamicText: function () {
			var sCurrentUserId = sap.ushell.Container.getUser().getId();
			if (Configuration.DYNAMIC_TEXT_USERS.indexOf(sCurrentUserId) !== -1) {
				_oRouter.navTo(this._DYNAMIC_TEXT_VIEW);
			} else {
				_oRouter.navTo(this._NOT_FOUND_VIEW);
			}
		}
	};
}, true);