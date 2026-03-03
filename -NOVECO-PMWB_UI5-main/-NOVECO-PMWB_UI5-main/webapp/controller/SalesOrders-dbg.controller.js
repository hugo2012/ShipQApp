sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/utils/jsonDynTable",
	"com/noveco/pmwb/utils/Charts",
], function (Controller, Util, dynTable, Charts) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.SalesOrders", {

		onInit: function () {
			sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onTabSelected, this);
			sap.ui.getCore().getEventBus().subscribe("settings", "Init", this.layoutInit, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);
			sap.ui.getCore().getEventBus().subscribe("Main", "EditToggle", this.editToggle, this);

			this._oModel = new sap.ui.model.json.JSONModel();
			this._oModel.setSizeLimit(10000);
			this.getView().setModel(this._oModel);

			Charts.draw21(this._oModel, "100_stacked_bar", this.getView().byId("id10"));

			this.byId("idBillingPlan").attachBrowserEvent("keydown", function (event) {
				Util.mapEnterToF2(event);
			});

		},

		onExit: function () {
			sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onTabSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("settings", "Init", this.layoutInit, this);
			sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this);
			sap.ui.getCore().getEventBus().unsubscribe("Main", "EditToggle", this.editToggle, this);
		},

		layoutInit: function () {
			this.setTable("idBills", "BIVL", "NOVECO.UI5_PMWB_SRV.BillList", "col_bill", "/rows_bill");
		},


		refreshColumns: function (oData, idTable, sMetaTable, sColumnDataPath) {
			const oTable = this.byId(idTable);
			const colList = Util.metadataColumns(sMetaTable, this);
			this._oModel.setProperty("/" + sColumnDataPath, colList);

			oTable.bindColumns({
				path: "/" + sColumnDataPath,
				factory: (sId, oContext) => {
					return this.columnFactory(oContext.getObject(), idTable);
				}
			});
		},

		setTable: function (idTable, sHandle, sMetaTable, sColumnDataPath, sRowsPath) {
			const oTable = this.byId(idTable);
			oTable.bindRows({
				path: sRowsPath
			});
			this.refreshColumns(Util.getTableColumns(sHandle), idTable, sMetaTable, sColumnDataPath);
		},

		editToggle: function (c, e, d) {
			if (Util.navigationCheck("TAB_SO_DETAILS") && this.uiModel().getProperty("/toolBar/SalesOrdersTab")) {
				this.setChangeMode(d.edit);

				this.getOwnerComponent().getModel("mainModel").callFunction(
					"/actionSO", {
					method: "GET",
					urlParameters: {
						Action: "TOGGLE_CHANGE",
						Value: ""
					},
					success: function (oData) {
						this.getData();
					}.bind(this)
				});
			}
		},

		onToolBarBtnPressed: function (event) {
			let urlParam, sControl, urlString;
			const selSO = this._oModel.getProperty("/ui/SalesOrderSelKey");

			switch (event.getSource().data("Action")) {
				case "ADD_YEAR":
					this.getOwnerComponent().getModel("mainModel").callFunction(
						"/actionSO", {
						method: "GET",
						urlParameters: {
							Action: "ADD_YEAR",
							Value: ""
						},
						success: oData => {
							this.getData();
						}
					});
					break;
				case "COPY_REV_FCAST":
					this.getOwnerComponent().getModel("mainModel").callFunction(
						"/actionSO", {
						method: "GET",
						urlParameters: {
							Action: "COPY_REV_FCAST",
							Value: ""
						},
						success: oData => {
							this.getData();
						}
					});
					break;
				case "DETAILS":
					urlParam = selSO.slice(0, 10).trim();
					sControl = "VIEW_SO_ITEM";

					urlString = Util.getHostUrl() + urlParam + ";L_CTRL-LOW=" + sControl;
					sap.m.URLHelper.redirect(urlString, true);

					break;
				case "EDIT":
					urlParam = selSO.slice(0, 10).trim();
					sControl = "CHAN_SO_ITEM";

					urlString = Util.getHostUrl() + urlParam + ";L_CTRL-LOW=" + sControl;
					sap.m.URLHelper.redirect(urlString, true);

					break;
				default:
			}
		},

		onTabSelected: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_SO_DETAILS")) {
				return;
			}
			if (!this.uiModel().getProperty("/toolBar/SalesOrdersTab")) { return; }

			Util.setGlobalVar("T1-ACTIVETAB", "TAB_SO_DETAILS", this.getOwnerComponent().getModel("mainModel"));

			this.setChangeMode(Util.editMode());
			this.getHeader();
		},

		setChangeMode: function (bEdit) {
			this._oModel.setProperty("/edit", bEdit);
			if (bEdit) {
				this.byId("kpiPanel").addStyleClass("editMode");

			} else {
				this.byId("kpiPanel").removeStyleClass("editMode");
			}
		},

		onTreeRowSelected: function (c, e, d) {
			if (!d || !Util.navigationCheck("TAB_SO_DETAILS") || this.uiModel().getProperty("/toolBar/SalesOrdersTab")) {
				return;
			}

			if (!this.uiModel().getProperty("/toolBar/SalesOrdersTab")) {
				const oNavTabBar = Util.getIconTabBar();
				oNavTabBar?.setSelectedKey("TAB_PROJECT_KPI");
				oNavTabBar?.fireSelect();
				return;
			}

			this.getHeader();
		},

		onDDSelectionChange: function (oEvent) {

			const changeVariable = oEvent.getSource().data("FieldName");
			const selectedKey = oEvent.getSource().getSelectedKey();

			Util.setGlobalVar(changeVariable, selectedKey, this.getOwnerComponent().getModel(
				"mainModel"), function () {
					this.getHeader(false);
				}.bind(this));
		},

		onReset: function () {
			Util.resetModel(this._oModel, ["col_bill"]);
			Util.blockPanel(false);
		},

		getData() {

			const oDataModel = this.getOwnerComponent().getModel("mainModel");
			oDataModel.read("/SO_KPISet", {
				success: oData => {
					this._oModel.setProperty("/kpi", oData.results[0]);
					Charts.setChart_21so(oData.results[0], "id10", this);
				}
			});
			oDataModel.read("/BillListSet", {
				success: oData => {
					const columns = this._oModel.getProperty("/col_bill");
					const sumRow = oData.results.reduce(function (acc, row) {
						columns
							.filter(x => x.sum)
							.forEach(function (col) {
								if (acc[col.name]) { acc[col.name] = +acc[col.name] + +row[col.name]; }
								else { acc[col.name] = +row[col.name]; }

							});
						return acc;
					}, {});
					oData.results.push(sumRow);
					this._oModel.setProperty("/rows_bill", oData.results);
				}
			});

			dynTable.loadTable({
				type: "SO_BILLING_PLAN",
				no_chart: true,
				editable: true,
				styleField: "cellstyles",
				totDecimal: 2,
				change: (event) => {

					const value = Util.valueToNumber(event.getParameter("value"));
					const field = event.getSource().getBindingInfo("value").binding.getPath().toUpperCase();
					const index_row = event.getSource().getParent().getIndex() + 1;

					if (Util.isDelClean()) { event.getSource().setValue(0); }
					this.getOwnerComponent().getModel("mainModel").callFunction(
						"/actionSO", {
						method: "GET",
						urlParameters: {
							Action: "HANDLE_SO_CHANGE",
							Value: `${index_row},${field},${value}`
						},
						success: function (oData) {
							this._oModel.setProperty("/ui", oData.actionSO);
							sap.ui.getCore().getEventBus().publish("main", "updateHeader", this);
							this.getData();
							if (oData.actionSO.DistStatusLight) {
								Util.blockPanel(true);
							} else {
								Util.blockPanel(false);
							}
						}.bind(this)
					});
				}
			}, this.byId("idBillingPlan"), this)
				.then(dynData => {
					this._oModel.setProperty("/dynData", dynData);
				});
		},

		getHeader(refreshList = true) {

			if (refreshList) {
				Util.setGlobalVar("GV_SALES_ORDER_DETAILS_750", " ", this.mainModel());
			}

			this.mainModel().callFunction(
				"/actionSO", {
				method: "GET",
				urlParameters: {
					Action: "GET_HDR",
					Value: ""
				},
				success: (oData, response) => {

					this._oModel.setProperty("/ui", oData.actionSO);
					this._oModel.setProperty("/so_sel", JSON.parse(oData.actionSO.SoJSON));
					this.getData();
				}
			});

		},

		columnFactory: function (oContext, sTabId) {

			const sName = oContext.name;
			const sType = oContext.type;
			const sLabel = oContext.label;
			const bVisible = oContext.visible;
			let iLen = oContext.length;
			let sColumnWidth;

			iLen = iLen ? parseInt(iLen, 10) : 10;

			switch (sType) {
				case "Edm.String":
					if (sName === "Description") {
						sColumnWidth = "20rem";
					} else if (iLen >= 15) {
						sColumnWidth = "11rem";
					} else if (iLen >= 7) {
						sColumnWidth = "9rem";
					} else if (iLen >= 6) {
						sColumnWidth = "5rem";
					} else {
						sColumnWidth = "3rem";
					}
					break;
				case "Edm.Boolean":
					sColumnWidth = "3em";
					break;
				default:
					sColumnWidth = "7em";
					break;
			}

			const oDateFormat = new sap.ui.model.type.Date({
				pattern: "dd.MM.yyyy"
			});

			let type;
			if (sType?.includes("Decimal")) {
				type = Util.floatType();
			} else if (sType?.includes("DateTime")) {
				type = oDateFormat;
			} else {
				type = new sap.ui.model.type.String();
			}
			const textFld = new sap.m.Text({
				text: {
					path: sName,
					type,
					formatter: function (v) {
						return +v === 0 ? null : v; // hide 0 values
					}
				},
				wrapping: false,
			});

			const iconStatus = new sap.ui.core.Icon({
				src: {
					path: "PaymntStatus",
					formatter: function (v) {
						let icon;
						switch (v) {
							case "@2O@":
								icon = "sap-icon://sys-cancel-2";
								break;
							case "@01@":
								icon = "sap-icon://accept";
								break;
							case "@1A@":
								icon = "sap-icon://warning2";
								break;
							default:
								icon = null;
						}
						return icon;
					}
				},
				color: {
					path: "PaymntStatus",
					formatter: function (v) {
						let color;
						switch (v) {
							case "@2O@":
								color = "Negative";
								break;
							case "@01@":
								color = "Positive";
								break;
							case "@1A@":
								color = "Critical";
								break;
							default:
								color = null;
						}
						return color;
					}
				},
				width: "15px",
				visible: true
			});

			const triggerHyperLink = (oEvent, colName) => {

				let urlParam, sControl, urlString;

				const oRow = oEvent.getSource().getParent().getBindingContext().getObject();
				const dateFormat = sap.ui.core.format.DateFormat.getDateInstance({
					pattern: "yyyyMMdd"
				});

				if (colName === "BillBelnr") {
					urlParam = oRow.BillBelnr;
					sControl = "BILL_BELNR";
					urlString = Util.getHostUrl() + urlParam + ";L_CTRL-LOW=" + sControl;
					sap.m.URLHelper.redirect(urlString, true);
				} else if (colName === "PaymntBelnr") {
					urlParam = [oRow.PaymntBelnr, dateFormat.format(oRow.PaymntDate)].toString();
					sControl = "PAYMNT_BELNR";

					this.getOwnerComponent().getModel("mainModel").callFunction(
						"/backendfunction", {
						method: "GET",
						urlParameters: {
							Action: "GET",
							Name: "GET",
							Value: "BUKRS"
						},
						success: (oData, response) => {
							urlParam = [urlParam, oData.results[0].Value].toString();
							urlString = Util.getHostUrl() + urlParam + ";L_CTRL-LOW=" + sControl;
							sap.m.URLHelper.redirect(urlString, true);
						},
						error: function (oError) { }
					});

				} else { return; }

			};

			const lnkDrilDown = new sap.m.Link({
				text: {
					path: sName,
					type: new sap.ui.model.type.String()
				},
				press: function (oEvent) {
					triggerHyperLink(oEvent, sName);
				}
			}).addStyleClass("hyperLinkRiskColor");

			const isHyperlink = function () {
				return !!(sName === "BillBelnr" || sName === "PaymntBelnr");
			};
			const isIcon = function () {
				return sName === "PaymntStatus";
			};
			let template;
			if (isIcon()) {
				template = iconStatus;
			} else if (isHyperlink()) {
				template = lnkDrilDown;
			} else {
				template = textFld;
			}

			let hAlign;
			if (isIcon()) {
				hAlign = "Center";
			} else if (sType?.includes("Decimal")) {
				hAlign = "End";
			} else {
				hAlign = "Begin";
			}

			const column = new sap.ui.table.Column(sTabId + sName, {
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
				template,
				hAlign
			});
			return column;
		}

	});

});