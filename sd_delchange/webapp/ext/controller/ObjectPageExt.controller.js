sap.ui.define([
    "sap/m/MessageToast", "sap/ui/core/mvc/Controller", "sap/ui/core/Core"
], function (e, t, i) {
    "use strict";
    return {
        onInit: function (e) {
            this.extensionAPI.attachPageDataLoaded(this.changeButtonText, this)
        },
        changeButtonText: function (e) {
            var t = sap.ui.getCore().byId("com.bosch.rb1m.sd.sddeliverychange::sap.suite.ui.generic.template.ObjectPage.view.Details::xRB1MxSD_C_DELIVERY_CHANGE_EWM--action::idSwitchToVL02NButton");
            var i = e.context.getObject().DistributionStatus;
            if (i === "") {
                t.setText("Switch to VL02N")
            } else {
                t.setText("Switch to VL03N")
            }
        },
        switchToVL02N: function (e) {
            if (sap.ushell && sap.ushell.Container && sap.ushell.Container.getService) {
                var t = this.getView().getBindingContext().getPath();
                var i = this.getView().getModel().getProperty(t + "/Delivery");
                if (typeof i !== "undefined") {
                    var a = sap.ushell.Container.getService("CrossApplicationNavigation");
                    var n = a.hrefForExternal({
                        target: {
                            semanticObject: "OutboundDelivery",
                            action: "changeInWebGUI"
                        },
                        params: {
                            "sap-ui-tech-hint": "GUI",
                            DynproNoFirstScreen: "X",
                            OutboundDelivery: i
                        }
                    });
                    sap.m.URLHelper.redirect(window.location.href.split("#")[0] + n, true)
                } else {
                    var o = "There is some technical issue while navigating application";
                    jQuery.sap.log.info(o);
                    othis.error(o)
                }
            }
        }
    }
});
