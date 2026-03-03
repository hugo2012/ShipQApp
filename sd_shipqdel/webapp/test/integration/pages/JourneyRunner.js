sap.ui.define([
    "sap/fe/test/JourneyRunner",
	"com/bosch/rb1m/sd/sdshipqdel/test/integration/pages/SHIPQ_DELList",
	"com/bosch/rb1m/sd/sdshipqdel/test/integration/pages/SHIPQ_DELObjectPage"
], function (JourneyRunner, SHIPQ_DELList, SHIPQ_DELObjectPage) {
    'use strict';

    var runner = new JourneyRunner({
        launchUrl: sap.ui.require.toUrl('com/bosch/rb1m/sd/sdshipqdel') + '/test/flp.html#app-preview',
        pages: {
			onTheSHIPQ_DELList: SHIPQ_DELList,
			onTheSHIPQ_DELObjectPage: SHIPQ_DELObjectPage
        },
        async: true
    });

    return runner;
});

