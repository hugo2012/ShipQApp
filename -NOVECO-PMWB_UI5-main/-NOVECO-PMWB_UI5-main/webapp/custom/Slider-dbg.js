sap.ui.define([
  "sap/ui/commons/Slider"
], function(Slider) {
  "use strict";

	Slider.prototype.onclick = function(oEvent) {
		// disable change on click
	};

  return Slider.extend("customSlider", {
    renderer: {	}
  });
});