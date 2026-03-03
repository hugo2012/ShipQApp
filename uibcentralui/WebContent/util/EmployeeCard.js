/*
 * Copyright (C) 2009-2019 SAP SE or an SAP affiliate company. All rights reserved.
 */
jQuery.sap.declare("com.bosch.uib.rb0g.uib_central_ui.util.EmployeeCard");
jQuery.sap.require("com.bosch.uib.rb0g.uib_central_ui.util.QuickView");
jQuery.sap.require("com.bosch.uib.rb0g.uib_central_ui.util.Conversions");

com.bosch.uib.rb0g.uib_central_ui.util.EmployeeCard = {
	displayEmployeeCard: function (oi18Bundle, oControl, oResult) {
		var oPageSettings = {
			pages: {
				header: oi18Bundle.getText("bc.title.employee"),
				icon: com.bosch.uib.rb0g.uib_central_ui.util.Conversions.formatterUserCardIcon(oResult.__metadata.media_src),
				title: oResult.DisplayName,
				description: oResult.Department,
				groups: [{
					heading: oi18Bundle.getText("bc.title.employee.contactDetails"),
					elements: [{
							label: oi18Bundle.getText("bc.label.employee.contactDetails.mobile"),
							value: oResult.MobilePhone,
							type: sap.m.QuickViewGroupElementType.mobile
						}, {
							label: oi18Bundle.getText("bc.label.employee.contactDetails.phone"),
							value: oResult.WorkPhone,
							type: sap.m.QuickViewGroupElementType.phone
						}, {
							label: oi18Bundle.getText("bc.label.employee.contactDetails.email"),
							value: oResult.Email,
							type: sap.m.QuickViewGroupElementType.email
						}

					]
				}, {
					heading: oi18Bundle.getText("bc.title.employee.company"),
					elements: [{
						label: oi18Bundle.getText("bc.label.employee.company.name"),
						value: oResult.Company
					}, {
						label: oi18Bundle.getText("bc.label.employee.company.address"),
						value: com.bosch.uib.rb0g.uib_central_ui.util.Conversions.getEmployeeAddress(oResult.Address)
					}]
				}]
			}
		};

		var oEmployeeBusinessCard = new com.bosch.uib.rb0g.uib_central_ui.util.QuickView(oPageSettings);
		oEmployeeBusinessCard.setContact(oResult);
		oEmployeeBusinessCard.setPlacement("Auto");

		oEmployeeBusinessCard.attachAfterClose(function (oEvent) {
			this.destroy();
		});

		if (oControl.$("username").length > 0) {
			oEmployeeBusinessCard.openBy(oControl.$("username"));
		} else {
			oEmployeeBusinessCard.openBy(oControl);
		}

	}
};