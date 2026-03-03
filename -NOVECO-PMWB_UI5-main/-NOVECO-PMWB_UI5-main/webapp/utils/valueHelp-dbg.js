sap.ui.define([
	"sap/ui/core/Fragment",
	"sap/m/SearchField",
	"sap/m/ColumnListItem",
	"sap/m/Label",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator"
], function (Fragment, SearchField, ColumnListItem, Label, Filter, FilterOperator) {
	"use strict";

	return {
		initHelpDialog: function (context, oView) {
			this._oConfigModel = new sap.ui.model.json.JSONModel();
			this._oDataModel = context.getOwnerComponent().getModel("mainModel");
		},

		_configF4Dialog: function (oCell) {

			this._oConfigModel.setData(this.setCol(oCell.data("fldName")));
			const aCols = this._oConfigModel.getData().cols;
			this._oBasicSearchField = new SearchField({
				showSearchButton: false
			});

			this._oValueHelpDialog.setKey(this._oConfigModel.getData().key);

			this._oValueHelpDialog.getFilterBar().setBasicSearch(this._oBasicSearchField);
			this._oValueHelpDialog.getFilterBar().destroyFilterGroupItems();
			this._oConfigModel.getData().searchFields.forEach(function (fld) {
				const fldParams = this._oConfigModel.getData().cols.find(element => element.template === fld);
				if (fldParams) {
					this._oValueHelpDialog.getFilterBar().addFilterGroupItem(new sap.ui.comp.filterbar.FilterGroupItem({
						groupName: "__$INTERNAL$",
						name: fldParams.template,
						label: fldParams.label,
						control: [new sap.m.Input({
							name: fldParams.template,
							value: fldParams.value
						})]
					}));
				}
			}.bind(this));

			this._oValueHelpDialog.getTableAsync().then(function (oTable) {
				oTable.setModel(this._oDataModel);
				oTable.setModel(this._oConfigModel, "columns");

				if (oTable.bindRows) {
					aCols.forEach(function (row, index) {
						if (row.hide) { oTable.getColumns()[index].setVisible(false); }
					});
					oTable.bindAggregation("rows", this._oConfigModel.getData().entitySet);
				}

				if (oTable.bindItems) {

					oTable.bindAggregation("items", this._oConfigModel.getData().entitySet, function () {
						return new ColumnListItem({
							cells: aCols.map(function (column) {
								return new Label({
									text: `{${column.template}}`
								});
							})
						});
					});
				}

				this._oValueHelpDialog.update();
			}.bind(this));
		},

		closeDialog: function () {
			this._oValueHelpDialog.close();
		},

		onFilterBarSearch: function (oEvent) {
			const sSearchQuery = this._oBasicSearchField.getValue(),
				aSelectionSet = oEvent.getParameter("selectionSet");

			const aFilters = aSelectionSet.filter(oControl => oControl.getValue()).map(oControl => new Filter({
				path: oControl.getName(),
				operator: FilterOperator.StartsWith,
				value1: oControl.getValue()
			}));



			const oFilter = this._oConfigModel.getData().filters.map((fld) => new Filter({
				path: fld,
				operator: FilterOperator.StartsWith,
				value1: sSearchQuery
			}));

			aFilters.push(new Filter({
				filters: oFilter,
				and: false
			}));

			this._filterTable(new Filter({
				filters: aFilters,
				and: true
			}));
		},

		_filterTable: function (oFilter) {
			const oValueHelpDialog = this._oValueHelpDialog;

			oValueHelpDialog.getTableAsync().then(function (oTable) {
				if (oTable.bindRows) {
					oTable.getBinding("rows").filter(oFilter);
				}

				if (oTable.bindItems) {
					oTable.getBinding("items").filter(oFilter);
				}

				oValueHelpDialog.update();
			});
		},

		onValueHelpOkPress: function (oEvent) {
			const aTokens = oEvent.getParameter("tokens");
			this._callCell.setValue(aTokens[0].getKey());

			this._callCell.fireChange();
			this._oValueHelpDialog.close();
		},

		openValueHelp: function (oEvent) {
			this._callCell = oEvent.getSource();
			if (this._oValueHelpDialog) {
				this._oValueHelpDialog.destroy();
				this._oValueHelpDialog = null;
			}

			const oCell = oEvent.getSource();
			Fragment.load({
				name: "com.noveco.pmwb.view.f.valueHelp",
				controller: this
			}).then((oDialog) => {
				this._oValueHelpDialog = oDialog;
				this._configF4Dialog(oCell);
				this._oValueHelpDialog.open();
			});
		},

		setCol: function (sType) {

			let cols;
			switch (sType) {
				case "Pernr":
				case "pernr":
					cols = {
						"cols": [{
							"label": "Pers.Num.",
							"template": "Pernr",
							"width": "7rem"
						}, {
							"label": "First Name",
							"template": "Vorna",
							"width": "15rem"
						}, {
							"label": "Last Name",
							"template": "Nachn"
						}],
						"entitySet": "/f4pernrSet",
						"filters": ["Vorna", "Nachn"],
						"searchFields": ["Vorna", "Nachn"],
						"key": "Pernr"
					};
					break;
				case "Kostl":
				case "kostl":
					cols = {
						"cols": [{
							"label": "Cost center",
							"template": "Kostl",
							"width": "7rem"
						}, {
							"label": "Cost Ctr. Short Text",
							"template": "Mctxt"
						}, {
							"label": "CO Area",
							"template": "Kokrs",
							"value": "M320",
							"width": "7rem"
						}, {
							"label": "Company Code",
							"template": "Bukrs",
							"hide": true,
							"value": "M320"
						}, {
							"label": "Person Resp.",
							"template": "Verak"
						}, {
							"label": "User Responsible",
							"template": "VerakUser"
						}],
						"entitySet": "/f4kostlSet",
						"filters": ["Mctxt"],
						"searchFields": ["Verak", "Kokrs", "Bukrs", "VerakUser", "Mctxt"],
						"key": "Kostl"
					};
					break;
				case "Lstar":
				case "lstar":
					cols = {
						"cols": [{
							"label": "Activity Type",
							"template": "Lstar",
							"width": "15rem"
						}, {
							"label": "CO Area",
							"template": "Kokrs",
							"width": "15rem",
							"value": "M320"
						}, {
							"label": "Language",
							"template": "Spras"
						}, {
							"label": "Act. Type Short Text",
							"template": "Mctxt"
						}],
						"entitySet": "/f4lstarSet",
						"filters": ["Mctxt"],
						"searchFields": ["Kokrs", "Spras", "Mctxt"],
						"key": "Lstar"
					};
					break;
				case "Meeht":
				case "meeht":
					cols = {
						"cols": [{
							"label": "Commercial",
							"template": "Mseh3",
							"width": "15rem",
							"hide": true
						}, {
							"label": "Internal UoM",
							"template": "Msehi",
							"width": "15rem"
						}, {
							"label": "UoM Text",
							"template": "Msehl"
						}, {
							"label": "Dimension text",
							"template": "Txdim"
						},],
						"entitySet": "/f4meehtSet",
						"filters": ["Txdim"],
						"searchFields": [],
						"key": "Msehi"
					};
					break;
				case "Ekorg":
				case "ekorg":
					cols = {
						"cols": [{
							"label": "Purchasing Org.",
							"template": "Ekorg",
							"width": "7rem"
						}, {
							"label": "Description",
							"template": "Ekotx"
						},],
						"entitySet": "/f4ekorgSet",
						"filters": ["Ekotx"],
						"searchFields": [],
						"key": "Ekorg"
					};
					break;
				case "Ekgrp":
				case "ekgrp":
					cols = {
						"cols": [{
							"label": "Purch. Group",
							"template": "Ekgrp",
							"width": "7rem"
						}, {
							"label": "Description",
							"template": "Eknam"
						}, {
							"label": "Tel.no.purch.gp",
							"template": "Ektel"
						}, {
							"label": "Fax Number",
							"template": "Telfx"
						}],
						"entitySet": "/f4ekgrpSet",
						"filters": ["Eknam"],
						"searchFields": ["Eknam", "Ektel", "Telfx"],
						"key": "Ekgrp"
					};
					break;
				case "Matkl":
				case "matkl":
					cols = {
						"cols": [{
							"label": "Material Group",
							"template": "Matkl",
							"width": "7rem"
						}, {
							"label": "Matl Grp Desc.",
							"template": "Wgbez"
						}, {
							"label": "Mat.Grp Desc. 2",
							"template": "Wgbez60"
						}, {
							"label": "Language",
							"template": "Spras",
							"value": "EN"
						}],
						"entitySet": "/f4matklASet",
						"filters": ["Wgbez"],
						"searchFields": ["Wgbez", "Wgbez60", "Spras"],
						"key": "Matkl"
					};
					break;
				case "Lifnr":
				case "lifnr":
					cols = {
						"cols": [{
							"label": "Vendor",
							"template": "Lifnr"
						}, {
							"label": "Name",
							"template": "Mcod1"
						}, {
							"label": "City",
							"template": "Mcod3"
						}, {
							"label": "Postal Code",
							"template": "Pstlz"
						}, {
							"label": "Country",
							"template": "Land1"
						}],
						"entitySet": "/f4lifnrSet",
						"filters": ["Mcod1"],
						"searchFields": ["Mcod1", "Mcod3", "Pstlz", "Land1"],
						"key": "Lifnr"
					};
					break;
				case "Kalka":
				case "kalka":
					cols = {
						"cols": [{
							"label": "Cost Type",
							"template": "CostType"
						}, {
							"label": "Description",
							"template": "Description"
						},],
						"entitySet": "/f4kalkaSet",
						"filters": ["Description"],
						"searchFields": [],
						"key": "CostType"
					};
					break;
			}
			return cols;
		}
	};
});