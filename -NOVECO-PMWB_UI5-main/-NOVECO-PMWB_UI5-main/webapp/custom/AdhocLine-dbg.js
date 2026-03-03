sap.ui.define([
	"sap/gantt/simple/AdhocLine",
	"sap/m/ResponsivePopover"
	
], function (AdhocLine,ResponsivePopover) {
	"use strict";

	return AdhocLine.extend("com.noveco.pmwb.custom.AdhocLine", {

		init: function () {
			
			com.noveco.pmwb.custom.AdhocLine.prototype.markerMouseEnter = function (oEvent) {
				
				if (this.getMarkerType() !== sap.gantt.simple.MarkerType.None) {
					// make the Adhoc line solid
					var oLine = this._getLine();
					var oLineSelected = document.getElementById(oLine.sId);
					oLineSelected.style.strokeDasharray = 0;
					oLineSelected.style.strokeWidth = this._getStrokeWidth() + 1;
					var oHeaderLine = this._getHeaderLine();
					var oHeaderLineSelected = document.getElementById(oHeaderLine.sId);
					oHeaderLineSelected.style.strokeDasharray = 0;
					oHeaderLineSelected.style.strokeWidth = this._getStrokeWidth() + 1;

					// open the popover showing the description
					var oSource = oEvent.getSource();
					var sDescription = this.getProperty("description");
					if (this._oPopover) {
						this._oPopover.destroy();
						this._oPopover = null;
					}
					
					if (sDescription) {
						setTimeout(function () {
							this._oPopover = new ResponsivePopover({
								placement: sap.m.PlacementType.Left,
								showArrow: false,
								showHeader: false,
								offsetX: -5,
								// offsetY: -5,
								content: [
									new sap.m.Text({
										text: sDescription
									})
								],
								afterClose: function (oEvent) {
									var element = oEvent.getSource();
									element.destroy();
									element = null;
								}
							}).addStyleClass("sapGanntChartMarkerTooltip");
							this._oPopover.openBy(oSource);
						}.bind(this), this.getMarkerPopoverDelay());
					}
				}
			};

		},

		renderer: "com.noveco.pmwb.custom.AdhocLine"
	});

});