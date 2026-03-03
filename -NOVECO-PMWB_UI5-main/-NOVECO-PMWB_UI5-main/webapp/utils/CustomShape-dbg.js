sap.ui.define([
	"sap/gantt/simple/BasePath"
], function (BasePath) {
	"use strict";

	const CustomPath = BasePath.extend("com.noveco.pmwb.utils.CustomPath");

	CustomPath.prototype.getD = function () {
		const oAxisTime = this.getAxisTime(),
			iXStart = oAxisTime.timeToView(this.getTime()),
			// iXEnd = oAxisTime.timeToView(this.getEndTime()),
			// rowHeight = this._iBaseRowHeight,
			iYCenter = this.getRowYCenter();


		if (!iXStart || !iYCenter) {
			return null;
		}

		return "M " + (iXStart) + " " + (iYCenter - 5) +
			"L " + (iXStart - 5) + " " + (iYCenter + 5) + " " +
			"L " + (iXStart + 5) + " " + (iYCenter + 5) + "	Z";

	};

	return CustomPath;
});
