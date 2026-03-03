sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"sap/ui/model/Filter",
	"sap/ui/table/Column",
	// 'sap/m/GroupHeaderListItem',
	"com/noveco/pmwb/utils/Util",
	"sap/ui/core/Fragment",
	"../utils/persoUtils",
	"../utils/constParam"

], function (Controller, Filter, Column, Util, Fragment, persoUtils, constParam) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.LineItems", {

		onInit: function () {
			sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().subscribe("ProjectReset", "Open", this.onOpenNew, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);
			// sap.ui.getCore().getEventBus().subscribe("menu", "exportExcel", this.exportTable,this);

			var oView = this.getView();
			var oDataModel = this.getOwnerComponent().getModel('mainModel');
			oDataModel.getMetaModel().loaded().then(function () {
				oView.setModel(oDataModel.getMetaModel(), "meta");
			});

			this._oModel = new sap.ui.model.json.JSONModel();

			oView.setModel(this._oModel);
			this.byId("idTableLineItems").bindRows({
				path: "/rows",
				parameters: {
					arrayNames: ['nodes']
				}
			});

		},

		onExit: function () {
			sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().unsubscribe("ProjectReset", "Open", this.onOpenNew, this);
			sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this);
			// sap.ui.getCore().getEventBus().unsubscribe("menu", "exportExcel", this.exportTable,this);
		},

		onReset: function () {
			var skipList = ['columns'];
			Util.resetModel(this._oModel, skipList);
			// this.fillTable();
		},

		onOpenNew: function () {
			this._oModel.oData['profiles'] = Util.getTableVariants('FCAS');
			var oDataModel = this.getOwnerComponent().getModel('mainModel');
			var oFilter = [];
			oFilter.push(new Filter("TableName", sap.ui.model.FilterOperator.EQ, "FCAS"));
			oDataModel.read("/ColumnSet", {
				filters: oFilter,
				success: function (oData) {
					var oColumns = Util.sortColumns(oData.results);
					// this.refreshColumns(oColumns);
					this.setTableColumns(oColumns, "idTableLineItems", "NOVECO.UI5_PMWB_SRV.LineItems", "columns", this.byId('idTableLineItems'));
					Util.defaultProfile('idVarianTreeTable', oColumns[0].Variant, this);
				}.bind(this),
				error: function () {}.bind(this)
			});
		},

		setTableColumns: function (oData, sTableId, sMetaTable, sColumnDataPath, oTable, bSaveLayout) {

			var param = {
				oData: oData,
				oModel: this._oModel,
				tableId: sTableId,
				metaTable: sMetaTable,
				columnDataPath: sColumnDataPath,
				oTable: oTable,
				bSave: bSaveLayout
			};

			Util.setTableColumns(param, this.columnFactory.bind(this), this);

		},

		onOpenPopover: function (oEvent) {
			persoUtils.onOpenPopover(oEvent, this);
		},

		onSelectProfile: function (profile) {

			var sTabVariant = profile;

			this.getOwnerComponent().getModel('mainModel').callFunction(
				"/getProfile", {
					method: "GET",
					urlParameters: {
						report: '/NOVECO/EPM_WORKBENCH',
						handle: 'FCAS',
						variant: sTabVariant
					},
					success: function (oData, response) {
						// this.byId('idTableLineItems').destroyColumns();
						var oColumns = Util.sortColumns(oData.results);
						this.setTableColumns(oColumns, "idTableLineItems", "NOVECO.UI5_PMWB_SRV.LineItems", "columns", this.byId('idTableLineItems'));
						// this.refreshColumns(oColumns);
						Util.setFreezColumn(this.byId("idTableLineItems"), oColumns);
					}.bind(this),
					error: function (oError) {}
				});
		},

		onTreeRowSelected: function (c, e, d) {

			// Need to fix multiple requests
			if (!d || !Util.navigationCheck('TAB_FCST_LINE_ITMS')) {
				return;
			}
			this.fillTable();
		},

		onIconTabBarSelect: function (c, e, d) {

			if (!d || !Util.navigationCheck('TAB_FCST_LINE_ITMS')) {
				return;
			}
			Util.setGlobalVar('T1-ACTIVETAB', 'TAB_FCST_LINE_ITMS', this.getOwnerComponent().getModel('mainModel'));
			this.fillTable();
		},

		fillTable: function () {

			var oModel = this.getOwnerComponent().getModel('mainModel');

			var oFilter = [];
			oFilter.push(new Filter("Pspid", sap.ui.model.FilterOperator.EQ, Util.getProjectId()));
			oFilter.push(new Filter("Objnr", sap.ui.model.FilterOperator.EQ, Util.getObjnr()));

			oModel.read("/LineItemsSet", {
				filters: oFilter,
				success: function (oData) {

					// Save received data	
					this._oModel.setProperty('/oData', oData.results.slice());

					var tabGroupBy = ['Posid'];

					this._oModel.setProperty('/rows', {
						nodes: Util.doGroup1(tabGroupBy, this._oModel.oData.oData, this._oModel.oData.columns)
					});

					Util.setBusyTabPanel(false);

				}.bind(this),
				error: function () {}.bind(this)
			});

		},

		onButtonPressed: function () {
			var table = this.byId("idTableLineItems");
			table.getColumns().map(function (col, index) {
				table.autoResizeColumn(index);
			});
		},

		onPersoButtonPressed: function (oEvent) {
			this['_oTPC' + 'idTableLineItems'].openDialog(persoUtils.get_oTPC_dialog_params());
		},

		onPersoRestore: function (oEvent) {
			//	Util.onPersoRestore(this['_oTPC'+'idTableLineItems']);

			var id = "idTableLineItems";
			var perso = this["_oTPC" + id];
			var param = constParam.persoHandle.call(this, id);
			perso.getPersoService().delPersData();
			perso.getPersoService().selectProfile(this._oModel.oData[param.colPath].find(x => x.TableName === param.handle).Variant, param,
				this);

		},

		columnFactory: function (sId, sHide, oContext, sColId) {

			var sName = oContext.name;
			var sType = oContext.type;
			var sLabel = oContext["sap:label"];
			var sSemantics = oContext['sap:semantics'];
			var bVisible = oContext['sap:visible'] !== "false" && !sHide;
			var iLen = oContext.maxLength;
			var sColumnWidth = "5rem";

			iLen = iLen ? parseInt(iLen, 10) : 10;

			switch (sType) {
			case 'Edm.String':
				if (sName === 'Description')
					sColumnWidth = "20rem";
				else if (iLen >= 15) {
					sColumnWidth = "11rem";
				} else if (iLen >= 7) {
					sColumnWidth = "9rem";
				} else if (iLen >= 6) {
					sColumnWidth = "5rem";
				} else {
					sColumnWidth = "3rem";
				}
				break;
			case 'Edm.Boolean':
				sColumnWidth = "3em";
				break;
			default:
				sColumnWidth = "7em";
				break;
			}

			var customData = new sap.ui.core.CustomData({
				key: 'keynoveco',
				writeToDom: true,
				value: "test"
			});

			var textFld = new sap.m.Text({
				text: {
					path: sName,
					type: sType.indexOf("Decimal") >= 0 ? Util.floatType(2) : new sap.ui.model.type.String
				},
				wrapping: false
			});

			var triggerHyperLink = function (oEvent, colName) {
				// var rowId = oEvent.getSource().getParent().getIndex();
				var cellValue = oEvent.getSource().getText();
				var UrlString;
				var sControl = 'lineitems';
				var oTableContext = oEvent.getSource().getParent().getBindingContext().getObject(); //this.byId("idTableLineItems").getContextByIndex(rowId);

				switch (colName) {
				case 'ActName':
				case 'Posid':
					Util.navigateTreeByPosid(cellValue);
					break;
				default:
					var uniqKey = [oTableContext.Objnr, oTableContext.Kstar, colName, 'lineitems'].toString();

					oEvent.getSource().getModel('mainModel').callFunction(
						"/backendfunction", {
							method: "GET",
							urlParameters: {
								Action: "DRILDOWN",
								Name: "DRILDOWN",
								Value: uniqKey
							},
							success: function (oData, response) {
								if (oData.results[0].Value) {
									UrlString = Util.getHostUrl() + uniqKey + ';L_CTRL-LOW=' + sControl;
									sap.m.URLHelper.redirect(UrlString, true);
								}
							}.bind(this),
							error: function (oError) {}
						});

					break;
				}
			}.bind(this);

			var lnkDrilDown = new sap.m.Link({
				text: {
					path: sName,
					type: sName === 'Posid' || sName === 'ActName' ? new sap.ui.model.type.String : Util.floatType(2)
				},
				enabled: {
					path: "Posid",
					formatter: function (v) {
						return !v || sName === 'Posid' ? true : false;
					}
				},
				emphasized: sName === 'Posid' ? true : false,
				press: function (oEvent) {
					triggerHyperLink(oEvent, sName);
				}
			}).addStyleClass('hyperLinkColor');

			var isHyperlink = function (fldName) {
				if ((sName === 'CostActualMe' || sName === 'CostActualTd' || sName === 'CostActual' || sName === 'CommitmentsMe' || sName ===
						'CommitmentsTd' || sName === 'Commitments')) {
					return true;
				} else {
					return false;
				}
			};

			return new sap.ui.table.Column(sColId, {
				visible: bVisible,
				grouped: false,
				sorted: false,
				sortProperty: false,
				filterProperty: false,
				showFilterMenuEntry: false,
				showSortMenuEntry: false,
				width: sColumnWidth,
				autoResizable: true,
				label: new sap.m.Label({
					text: sLabel
				}),

				template: isHyperlink(sName) || (sName === 'Posid') || (sName === 'ActName') ? lnkDrilDown : textFld,

				hAlign: sType && sType.indexOf("Decimal") >= 0 ? "End" : "Begin"
			});

		}

	});

});