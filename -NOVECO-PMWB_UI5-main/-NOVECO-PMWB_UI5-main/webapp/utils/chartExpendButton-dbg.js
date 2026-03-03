sap.ui.define([], function () {
	"use strict";
	return {
		initExpandButton: function (PanelId, htmlControlId, chartContainerId, that) {
		
			var oHtml = that.byId(htmlControlId);

			that.byId(PanelId).attachBrowserEvent("mouseenter", function (event) {
				var id = that.byId(htmlControlId).getId();
				$("#" + id).css("visibility", "visible");

			}.bind(that));
			that.byId(PanelId).attachBrowserEvent("mouseleave", function (event) {
				var id = that.byId(htmlControlId).getId();
				$("#" + id).css("visibility", "hidden");
			}.bind(that));

			if (!oHtml) {
				var sId = that.createId(htmlControlId);
				oHtml = new sap.ui.core.HTML(sId, {
					// the static content as a long string literal
					content: "<div style='position:inherit;visibility:hidden'>" +
						"<a style='position:absolute;top:0px;left:calc( 100% - 20px )' class='graph-expand'>" +
						"<svg xmlns='http://www.w3.org/2000/svg' xmlns:xlink='http://www.w3.org/1999/xlink' viewBox='0 0 16 16' width='12px' height='12px'" +
						"style='position: absolute;top: 4px;right: 3px;'>" +
						"<path vector-effect='non-scaling-stroke' d='M9.645 5.648L13.244 2h-3.205V1h4.9v5h-1V2.719l-3.584 3.633zm-4 4L2.06 13.281V10h-1v5h4.9v-1H2.756l3.6-3.648zM14 10.04v3.205l-3.648-3.6-.704.711 3.633 3.584H10v1h5v-4.9zM2 2.756l3.648 3.6.704-.711L2.719 2.06H6v-1H1v4.9h1z'></path>" +
						"</svg></a>" +
						"</div>",

					preferDOM: false,

					// use the afterRendering event for 2 purposes
					afterRendering: function (oEvent) {
						
						if (!oEvent.getParameters()["isPreservedDOM"]) {
							var $DomRef = oEvent.getSource().$();
							$DomRef.click(function (oEvent) {
								// var oContainer = sap.ui.getCore().byId(chartContainerId);
								var oContainer = sap.ui.getCore().byId(event.currentTarget.parentElement.parentElement.id).getContent()[0];

								// var oContainer = that.byId(chartContainerId);
								oContainer.removeStyleClass("hideChartToolbar");
								oContainer.setFullScreen(true);
								oContainer.getToolbar().getAggregation('content')[3].attachPress(function (event) {
									var oContainer = event.getSource().getParent().getParent();
									oContainer.addStyleClass("hideChartToolbar");
								}.bind(that));
							}.bind(that));
						}
					}.bind(that)
				});

				var oLayout = that.byId(PanelId);
				oLayout.addContent(oHtml);
			}

		}
	};

});