sap.ui.define([
	"sap/ui/table/Table",
	"sap/ui/table/TableRenderer",
	// "sap/ui/table/extensions/KeyboardDelegate",
	// "sap/ui/table/utils/TableUtils",

], function (Table, TableRenderer) {
	"use strict";

	var customTable = Table.extend("com.noveco.pmwb.cutoms.uiTable", {
		renderer: {},

		init: function () {

			com.noveco.pmwb.custom.extensions = sap.ui.core.Renderer.extend(sap.ui.table.extensions);
			
			if (sap.ui.table.extensions)
				com.noveco.pmwb.custom.extensions.KeyboardDelegate = sap.ui.core.Renderer.extend(sap.ui.table.extensions.KeyboardDelegate);
			else 
				com.noveco.pmwb.custom.extensions.KeyboardDelegate = sap.ui.core.Renderer.extend(sap.ui.table.TableKeyboardDelegate2);
				
			com.noveco.pmwb.custom.TablePersoController = sap.ui.core.Renderer.extend(sap.ui.table.TablePersoController);

			com.noveco.pmwb.custom.TablePersoController.prototype._manageTableEventHandlers = function (oTable, bAttach) {
				this._aTableEvents.push('columnFreeze');
				for (var i = 0, l = this._aTableEvents.length; i < l; i++) {
					var fn = oTable[(bAttach ? "attachEvent" : "detachEvent")];
					fn.apply(oTable, [this._aTableEvents[i], this._tableEventHandler, this]);
				}
			};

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

			com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsapright = function (oEvent) {
				if (event.target.localName === 'input' && (event.target.selectionStart === event.target.value.length)) {
					var elements = $(event.target).parentsUntil("tr");
					var depthToRowElement = elements.length;
					var cell = elements[elements.length - 1];
					$(cell).next().focus();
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
				if (event.target.localName === 'input') {
					var elements = $(event.target).parentsUntil("tbody");
					var cRow = elements[elements.length - 1];
					var cCell = elements[elements.length - 2];
					var cell = $(cRow).prev().children()[cCell.cellIndex];
					$(cell).focus();
				}
			};

			com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsapdown = function (oEvent) {
				if (event.target.localName === 'input') {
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
			
			
			// function preventItemNavigation(oEvent, bPrevent) {
			// 	oEvent.setMarked("sapUiTableSkipItemNavigation", bPrevent !== false);
			// }


			// com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsappageup = function (oEvent) {
			// 	console.log("pageUp");
			// 	if (this._getKeyboardExtension().isInActionMode()) {
			// 		return;
			// 	}
			// 	oEvent.preventDefault(); // Prevent scrolling the page.
			// };

			if (Table.prototype.init)
				Table.prototype.init.call(this);
		}
	});

	// var customTableExtensions = sap.ui.table.extensions.extend("com.noveco.pmwb.custom.extensions", {

	// });

	// var customKeyboardDelegate = sap.ui.table.extensions.KeyboardDelegate.extend("com.noveco.pmwb.custom.extensions.KeyboardDelegate", {
	// 	renderer: {},

	// 	init: function ( ) {
	// 		if (KeyboardDelegate.prototype.init)
	// 			KeyboardDelegate.prototype.init.call(this);
	// 	}

	// });

	// customKeyboardDelegate.prototype.onsaptabnext = function (oEvent) {
	// 			console.log("skipTAB");
	// 			if (event.target.localName === 'td') {
	// 				$(event.target).next().focus();
	// 			} else {
	// 				var elements = $(event.target).parentsUntil("tr");
	// 				var depthToRowElement = elements.length;
	// 				var cell = elements[elements.length - 1];
	// 				$(cell).next().focus();
	// 			}
	// };

	// customTable.prototype	

	// 	init: function () {

	// 		com.noveco.pmwb.custom.uiTable = sap.ui.core.Renderer.extend(sap.ui.table.Table);
	// 		// com.noveco.pmwb.custom.TableRenderer = sap.ui.core.Renderer.extend(sap.ui.table.TableRenderer);

	// 		com.noveco.pmwb.custom.extensions = sap.ui.core.Renderer.extend(sap.ui.table.extensions);
	// 		com.noveco.pmwb.custom.extensions.KeyboardDelegate = sap.ui.core.Renderer.extend(sap.ui.table.extensions.KeyboardDelegate);

	// 		// test
	// 		com.noveco.pmwb.custom.TablePersoController = sap.ui.core.Renderer.extend(sap.ui.table.TablePersoController);
	// 		com.noveco.pmwb.custom.TablePersoController.prototype._manageTableEventHandlers = function (oTable, bAttach) {
	// 			this._aTableEvents.push('columnFreeze');
	// 			for (var i = 0, l = this._aTableEvents.length; i < l; i++) {
	// 				var fn = oTable[(bAttach ? "attachEvent" : "detachEvent")];
	// 				fn.apply(oTable, [this._aTableEvents[i], this._tableEventHandler, this]);
	// 			}
	// 		};

	// 		com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsaptabnext = function (oEvent) {
	// 			// console.log("skipTAB");
	// 			if (event.target.localName === 'td') {
	// 				$(event.target).next().focus();
	// 			} else {
	// 				var elements = $(event.target).parentsUntil("tr");
	// 				var depthToRowElement = elements.length;
	// 				var cell = elements[elements.length - 1];
	// 				$(cell).next().focus();
	// 			}
	// 		};

	// 		com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsapright = function (oEvent) {
	// 			// console.log("onSapRight");

	// 			if (event.target.localName === 'input' && (event.target.selectionStart === event.target.value.length)) {
	// 				var elements = $(event.target).parentsUntil("tr");
	// 				var depthToRowElement = elements.length;
	// 				var cell = elements[elements.length - 1];
	// 				$(cell).next().focus();
	// 			}
	// 		};

	// 		com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsaptabprevious = function (oEvent) {
	// 			if (event.target.localName === 'td') {
	// 				$(event.target).prev().focus();
	// 			} else {
	// 				var elements = $(event.target).parentsUntil("tr");
	// 				var depthToRowElement = elements.length;
	// 				var cell = elements[elements.length - 1];
	// 				$(cell).prev().focus();
	// 			}
	// 		};

	// 		com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsapleft = function (oEvent) {

	// 			if (event.target.localName === 'input' && (event.target.selectionEnd === 0)) {
	// 				var elements = $(event.target).parentsUntil("tr");
	// 				var depthToRowElement = elements.length;
	// 				var cell = elements[elements.length - 1];
	// 				$(cell).prev().focus();
	// 			}
	// 		};

	// 		com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsapup = function (oEvent) {

	// 			if (event.target.localName === 'input') { // && (event.target.selectionEnd === 0)) {
	// 				var elements = $(event.target).parentsUntil("tbody");
	// 				var cRow = elements[elements.length - 1];
	// 				var cCell = elements[elements.length - 2];
	// 				var cell = $(cRow).prev().children()[cCell.cellIndex];
	// 				$(cell).focus();
	// 			}
	// 		};

	// 		com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsapdown = function (oEvent) {
	// 			console.log("onSapup");

	// 			if (event.target.localName === 'input') { // && (event.target.selectionStart === event.target.value.length)) {
	// 				// if (event.target.selectionStart !== event.target.value.length && !event.target.readOnly) return;
	// 				var elements = $(event.target).parentsUntil("tbody");
	// 				var cRow = elements[elements.length - 1];
	// 				var cCell = elements[elements.length - 2];
	// 				var cell = $(cRow).next().children()[cCell.cellIndex];

	// 				$(cell).focus();
	// 			}
	// 		};

	// 		com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsappagedown = function (oEvent) {
	// 			console.log("pageDown");
	// 			com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsappagedown.apply(this, arguments);
	// 		};

	// 		com.noveco.pmwb.custom.extensions.KeyboardDelegate.prototype.onsappageup = function (oEvent) {
	// 			console.log("pageUp");

	// 		};

	// 		com.noveco.pmwb.custom.uiTable.prototype.init.call(this);
	// 	},

	// 	renderer: {}

	// 	// "com.noveco.pmwb.custom.TableRenderer"

	// });

	return customTable;

});