/*!
 * SAP UI development toolkit for HTML5 (SAPUI5)

		(c) Copyright 2009-2015 SAP SE. All rights reserved
	
 */
sap.ui.define(["sap/gantt/simple/BaseGroup"], function (t) {
    "use strict";
    var a = t.extend("sap.gantt.sample.GanttChartContainer.UtilizationGroup", {
        metadata: {
            aggregations: {
                utilizationLine: {
                    type: "sap.gantt.simple.UtilizationLineChart",
                    multiple: false,
                    sapGanttLazy: true
                },
                utilizationBar: {
                    type: "sap.gantt.simple.UtilizationBarChart",
                    multiple: false,
                    sapGanttLazy: true
                },
                baseTexts: {
                    type: "sap.gantt.simple.BaseText",
                    multiple: true,
                    singularName: "baseText",
                    sapGanttLazy: true
                }
            }
        },
        init: function () {},
        renderer: {}
    });
    return a
}, true);
// # sourceMappingURL=utilizationGroup.js.map
