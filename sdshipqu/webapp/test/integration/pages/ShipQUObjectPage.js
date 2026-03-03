sap.ui.define(['sap/fe/test/ObjectPage'], function(ObjectPage) {
    'use strict';

    var CustomPageDefinitions = {
        actions: {},
        assertions: {}
    };

    return new ObjectPage(
        {
            appId: 'com.bosch.rb1m.sd.sdshipqu',
            componentId: 'ShipQUObjectPage',
            contextPath: '/ShipQU'
        },
        CustomPageDefinitions
    );
});