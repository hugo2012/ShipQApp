sap.ui.define([
	"sap/gantt/def/pattern/BackSlashPattern",
	"sap/gantt/simple/UtilizationBarChart",
], function (BackSlashPattern, UtilizationBarChart) {
	"use strict";

	return UtilizationBarChart.extend("com.noveco.custom.UtilizationBarChart", {

		init: function () {

			com.noveco.custom.UtilizationBarChart = sap.ui.core.Renderer.extend(sap.gantt.simple.UtilizationBarChart);

			com.noveco.custom.UtilizationBarChart.prototype.destroy = function () {
				sap.gantt.simple.UtilizationChart.prototype.destroy.apply(this, arguments);

				if (this.mDefaultDefs) {
					this.mDefaultDefs.destroy();
				}
			};

			sap.gantt.simple.UtilizationBarChart.prototype.init.call(this);

		},

		renderer: {}

	});
});