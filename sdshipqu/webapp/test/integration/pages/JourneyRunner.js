sap.ui.define([
    "sap/fe/test/JourneyRunner",
	"com/bosch/rb1m/sd/sdshipqu/test/integration/pages/ShipQUList",
	"com/bosch/rb1m/sd/sdshipqu/test/integration/pages/ShipQUObjectPage"
], function (JourneyRunner, ShipQUList, ShipQUObjectPage) {
    'use strict';

    var runner = new JourneyRunner({
        launchUrl: sap.ui.require.toUrl('com/bosch/rb1m/sd/sdshipqu') + '/test/flp.html#app-preview',
        pages: {
			onTheShipQUList: ShipQUList,
			onTheShipQUObjectPage: ShipQUObjectPage
        },
        async: true
    });

    return runner;
});

