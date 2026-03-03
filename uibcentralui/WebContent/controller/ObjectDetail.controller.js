sap.ui.define([
	"sap/ui/core/routing/History",
	"sap/m/Label",
	"sap/m/Text",
	"sap/ui/Device",
	"sap/ui/layout/form/FormElement",
	"sap/ui/layout/ResponsiveFlowLayoutData",
	"com/bosch/uib/rb0g/uib_central_ui/controller/BaseController"
], function (
	History,
	Label,
	Text,
	Device,
	FormElement,
	ResponsiveFlowLayoutData,
	BaseController
) {
	"use strict";

	return BaseController.extend("com.bosch.uib.rb0g.uib_central_ui.controller.ObjectDetail", {

		onInit: function () {
			this.getRouter().getRoute("objectDetail").attachMatched(this.onRouteMatched, this);
			this.fnAddCustomClassForIconTabBarContent();
		},
		onRouteMatched: function () {
			var oData = sap.ui.getCore().getModel("objectDetail");
			if (oData) {
				this.fnDisplayCustomAttributesData(oData.getData());
			}
		},
		onNavBack: function () {
			var sPreviousHash = History.getInstance().getPreviousHash();
			if (sPreviousHash !== undefined) {
				var aParts = sPreviousHash.split("/");
				var sWorkItemId = aParts[2];
				var rSpecialCharacters = /[^a-zA-Z0-9-_. ]/g;
				var bContainsSpecialCharacters = rSpecialCharacters.test(sWorkItemId);
				if (bContainsSpecialCharacters) {
					history.go(-2); // eslint-disable-line sap-no-history-manipulation
				} else {
					history.go(-1);
				}
			} else {
				this.getRouter().navTo("object", {}, true);
			}
		},
		/* Display details information on Information tab */
		fnDisplayCustomAttributesData: function (oData) {
			var iColumnIndex = Device.system.phone ? 0 : 1;
			var oCustomAttributesContainer = this.getView().byId("customAttributesFormContainer");
			var aElements = [];
			oCustomAttributesContainer.destroyFormElements();

			if (oData.header.length > 0 && oData.rows) {
				for (var i = 0; i < oData.header.length; i++) {
					var oFormElement = new FormElement("", {});
					oFormElement.setLayoutData(new ResponsiveFlowLayoutData("", {
						linebreak: true,
						margin: false
					}));

					var oLabel = new Label("", {
						text: oData.header[i].headerValue
					});
					oLabel.setLayoutData(new ResponsiveFlowLayoutData("", {
						weight: 3,
						minWidth: 192
					}));
					oFormElement.setLabel(oLabel);

					var oText = new Text("", {
						text: oData.rows[i + iColumnIndex]
					});
					oText.setLayoutData(new ResponsiveFlowLayoutData("", {
						weight: 5
					}));

					oFormElement.addField(oText);
					oCustomAttributesContainer.addFormElement(oFormElement);
					aElements.push(oFormElement);
				}
			}
		},
		/* Add custom class for Icon Tab Bar content */
		fnAddCustomClassForIconTabBarContent: function () {
			if (Device.system.phone) {
				return;
			}
			var oIconTabBarMulti = this.byId("idIconTabBarMultiDetail");
			if (oIconTabBarMulti) {
				oIconTabBarMulti.addStyleClass("customIconTabBar");
			}
		}

	});

});