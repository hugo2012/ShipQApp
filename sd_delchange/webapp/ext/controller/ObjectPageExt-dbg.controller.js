sap.ui.define([
    "sap/m/MessageToast",
    "sap/ui/core/mvc/Controller",
    "sap/ui/core/Core"
], 

function(MessageToast, Controller, Core) {
    'use strict';

    return {
        onInit: function(oEvent) {
            //To trigger the changeButtonText on navigation from List-->Object page
            this.extensionAPI.attachPageDataLoaded(this.changeButtonText, this);
        },
        changeButtonText : function(oEvent){
            var oButton = sap.ui.getCore().byId("com.bosch.rb1m.sd.sddeliverychange::sap.suite.ui.generic.template.ObjectPage.view.Details::xRB1MxSD_C_DELIVERY_CHANGE_EWM--action::idSwitchToVL02NButton");
            var oDistributionStatus = oEvent.context.getObject().DistributionStatus;
            if (oDistributionStatus === ''){
                oButton.setText('Switch to VL02N');
            }
            else{
                oButton.setText('Switch to VL03N');
            }
        },
        switchToVL02N: function(oEvent) {
            if (sap.ushell && sap.ushell.Container && sap.ushell.Container.getService)
            {
                var sPath = this.getView().getBindingContext().getPath();
                var deliveryNumber = this.getView().getModel().getProperty(sPath + "/Delivery");

                if (typeof deliveryNumber !== 'undefined'){
                    var oCrossAppNavigator = sap.ushell.Container.getService("CrossApplicationNavigation");
                    var hash = oCrossAppNavigator.hrefForExternal({ 
                        target: { 
                            semanticObject: "OutboundDelivery", 
                            action:         "changeInWebGUI" 
                        },
                        params: {
                            "sap-ui-tech-hint":    "GUI",
                            "DynproNoFirstScreen": "X",
                            "OutboundDelivery":    deliveryNumber
                        }
                    });
                    sap.m.URLHelper.redirect(window.location.href.split('#')[0] + hash, true);
                }
                else
                {
                    var text = "There is some technical issue while navigating application";
                    jQuery.sap.log.info(text);
                    othis.error(text);
                }
            }
        }
    };
});