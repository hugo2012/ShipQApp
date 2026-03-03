sap.ui.define(['sap/fe/test/ObjectPage'], function(ObjectPage) {
    'use strict';

    var CustomPageDefinitions = {
        actions: {},
        assertions: {}
    };

    return new ObjectPage(
        {
            appId: 'com.bosch.rb1m.sd.sdshipqdel',
            componentId: 'SHIPQ_DELObjectPage',
            contextPath: '/SHIPQ_DEL'
        },
        CustomPageDefinitions
    );
});