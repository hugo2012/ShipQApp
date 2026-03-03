sap.ui.define([
	"sap/ui/table/TreeTable",
	// "com/noveco/pmwb/custom/uiTable"

], function (TreeTable) {
	"use strict";

	var CustomTreeTable = TreeTable.extend("com.noveco.pmwb.custom.TreeTable", {
		renderer: function (oRm, oControl) {
			TreeTable.getMetadata().getRenderer().render(oRm, oControl);
		},
		
		init: function () {
			// console.log("initCustomTreeTable");
			com.noveco.pmwb.custom.TreeTable = sap.ui.core.Renderer.extend(sap.ui.table.TreeTable);
			
			com.noveco.pmwb.custom.extensions = sap.ui.core.Renderer.extend(sap.ui.table.extensions);
			com.noveco.pmwb.custom.extensions.KeyboardDelegate = sap.ui.core.Renderer.extend(sap.ui.table.extensions.KeyboardDelegate);

			com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsaptabnext = function (oEvent) {
				if (event.target.localName === 'td') {
					$(event.target).next().focus();
				} else {
					var elements = $(event.target).parentsUntil("tr");
					var depthToRowElement = elements.length;
					var cell = elements[elements.length - 1];
					$(cell).next().focus();
				}
			};

			com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsapright = function (oEvent) {
				if (event.target.localName === 'input' && (event.target.selectionStart === event.target.value.length)) {
					var elements = $(event.target).parentsUntil("tr");
					var depthToRowElement = elements.length;
					var cell = elements[elements.length - 1];
					$(cell).next().focus();
				}
			};

			com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsaptabprevious = function (oEvent) {
				if (event.target.localName === 'td') {
					$(event.target).prev().focus();
				} else {
					var elements = $(event.target).parentsUntil("tr");
					var depthToRowElement = elements.length;
					var cell = elements[elements.length - 1];
					$(cell).prev().focus();
				}
			};

			com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsapleft = function (oEvent) {
				if (event.target.localName === 'input' && (event.target.selectionEnd === 0)) {
					var elements = $(event.target).parentsUntil("tr");
					var depthToRowElement = elements.length;
					var cell = elements[elements.length - 1];
					$(cell).prev().focus();
				}
			};

			com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsapup = function (oEvent) {

				if (event.target.localName === 'input' && (event.target.selectionEnd === 0)) {
					var elements = $(event.target).parentsUntil("tbody");
					var cRow = elements[elements.length - 1];
					var cCell = elements[elements.length - 2];
					var cell = $(cRow).prev().children()[cCell.cellIndex];
					$(cell).focus();
				}
			};

			com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsapdown = function (oEvent) {
				if (event.target.localName === 'input' && (event.target.selectionStart === event.target.value.length)) {
					// if (event.target.selectionStart !== event.target.value.length && !event.target.readOnly) return;
					var elements = $(event.target).parentsUntil("tbody");
					var cRow = elements[elements.length - 1];
					var cCell = elements[elements.length - 2];
					var cell = $(cRow).next().children()[cCell.cellIndex];

					$(cell).focus();
				}
			};
			
			// com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsappagedown = function (oEvent) {
			// 	console.log("pageDown");
			// };
			
			// com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsappageup = function (oEvent) {
			// 	console.log("pageUp");
			// };
			
			
			com.noveco.pmwb.custom.TreeTable.prototype.init.call(this);
			
		}
	});

	return CustomTreeTable;
});