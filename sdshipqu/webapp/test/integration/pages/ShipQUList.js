sap.ui.define(['sap/fe/test/ListReport'], function(ListReport) {
    'use strict';

    var CustomPageDefinitions = {
        actions: {},
        assertions: {}
    };

    return new ListReport(
        {
            appId: 'com.bosch.rb1m.sd.sdshipqu',
            componentId: 'ShipQUList',
            contextPath: '/ShipQU'
        },
        CustomPageDefinitions
    );
});