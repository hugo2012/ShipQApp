/* eslint-disable max-len */
sap.ui.define([
	"com/noveco/pmwb/controller/baseController",
	"sap/ui/model/Filter",
	"com/noveco/pmwb/utils/Util",
	"com/noveco/pmwb/utils/Charts",
	"com/noveco/pmwb/utils/chartExpendButton",
	"com/noveco/pmwb/utils/valueHelp",
	"com/noveco/pmwb/custom/Input",
	"../utils/persoUtils",
	"../utils/constParam"
], function (Controller, Filter, Util, Charts, chartFullScreen, valueHelp, Input, persoUtils, constParam) {
	"use strict";

	return Controller.extend("com.noveco.pmwb.controller.DetailForecasting", {

		onInit: function () {

			valueHelp.initHelpDialog(this, this.getView());

			sap.ui.getCore().getEventBus().subscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().subscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().subscribe("settings", "Init", this.layoutInit, this);
			sap.ui.getCore().getEventBus().subscribe("project", "reset", this.onReset, this);
			sap.ui.getCore().getEventBus().subscribe("ProjectReset", "Open", this.onOpenNew, this);
			sap.ui.getCore().getEventBus().subscribe("Main", "EditToggle", this.editToggle, this);
			// sap.ui.getCore().getEventBus().subscribe("menu", "exportExcel", this.exportTable,this);

			const oView = this.getView();
			const oDataModel = this.getOwnerComponent().getModel("mainModel");
			oDataModel.getMetaModel().loaded().then(function () {
				oView.setModel(oDataModel.getMetaModel(), "meta");
			});

			this._f4Model = new sap.ui.model.json.JSONModel();
			this._f4Model.setSizeLimit(100000);

			this._oModel = new sap.ui.model.json.JSONModel();
			oView.setModel(this._oModel);

			this._uiModel = this.getOwnerComponent().getModel("headerModel");
			oView.setModel(this._uiModel, "header");

			this._oModel.setProperty("/edit", false);
			this.setupTable("idDetailForecast", "/rows");
			this.setupTable("idDetForecastDist", "/dist_data");

			this.byId("idType").attachChange((event) => {
				this.getDistrib(event.getParameter("selectedItem").getKey());
			});

			this.byId("idDetForecastDist").attachBrowserEvent("keydown", function (event) {
				Util.mapEnterToF2(event);
			});
			this.byId("idDetailForecast").attachBrowserEvent("keydown", function (event) {
				Util.mapEnterToF2(event);
			});

			this.byId("idDetailForecast").addCustomData(new sap.ui.core.CustomData({ // PersoService: customDataKey
				key: "persoKey",
				value: "PersoTable"
			}));

			Charts.draw21combination_timeseries(this._oModel, "column", this.getView().byId("idDetFcastVizFrame"));
			chartFullScreen.initExpandButton("idDetFcastChartPanel", "htmlControl", "idDetFcastChartContainer", this);

		},

		onExit: function () {
			sap.ui.getCore().getEventBus().unsubscribe("Tree", "RowSelected", this.onTreeRowSelected, this);
			sap.ui.getCore().getEventBus().unsubscribe("Tab", "TabSelected", this.onIconTabBarSelect, this);
			sap.ui.getCore().getEventBus().unsubscribe("settings", "Init", this.layoutInit, this);
			sap.ui.getCore().getEventBus().unsubscribe("project", "reset", this.onReset, this);
			sap.ui.getCore().getEventBus().unsubscribe("ProjectReset", "Open", this.onOpenNew, this);
			sap.ui.getCore().getEventBus().unsubscribe("Main", "EditToggle", this.editToggle, this);
			// sap.ui.getCore().getEventBus().unsubscribe("menu", "exportExcel", this.exportTable,this);
		},

		closeDialog: function () {
			valueHelp.closeDialog();
		},

		onValueHelpOkPress: function (e) {
			valueHelp.onValueHelpOkPress(e);
		},

		onFilterBarSearch: function (e) {
			valueHelp.onFilterBarSearch(e);
		},

		onOpenNew: function () {
			this.f4_data();
		},

		editToggle: function (c, e, d) {
			if (Util.navigationCheck("TAB_DET_CTC_PLAN")) { this.setChangeMode(d.edit); }
		},

		f4_data: function () {

			const model = this.getOwnerComponent().getModel("mainModel");

			model.callFunction(
				"/f4DetFcastLookup", {
				method: "GET",
				urlParameters: {
					name: "KALKA"
				},
				success: (oData) => {
					this._oModel.setProperty("/kalka", oData.results);
				},
				error: function () { }
			});

			model.callFunction(
				"/f4DetFcastLookup", {
				method: "GET",
				urlParameters: {
					name: "LSTAR"
				},
				success: (oData) => {
					this._oModel.setProperty("/lstar", oData.results);
				},
				error: function () { }
			});

			model.callFunction(
				"/f4DetFcastLookup", {
				method: "GET",
				urlParameters: {
					name: "KOSTL"
				},
				success: (oData) => {
					this._oModel.setProperty("/kostl", oData.results);
				},
				error: function () { }
			});

			model.callFunction(
				"/f4DetFcastLookup", {
				method: "GET",
				urlParameters: {
					name: "MATKL"
				},
				success: (oData) => {
					this._oModel.setProperty("/matkl", oData.results);
				},
				error: function () { }
			});

			model.callFunction(
				"/f4DetFcastLookup", {
				method: "GET",
				urlParameters: {
					name: "ARBPL"
				},
				success: (oData) => {
					this._oModel.setProperty("/arbpl", oData.results);
				},
				error: function () { }
			});

			model.callFunction(
				"/f4DetFcastLookup", {
				method: "GET",
				urlParameters: {
					name: "WERKS"
				},
				success: (oData) => {
					this._oModel.setProperty("/werks", oData.results);
				},
				error: function () { }
			});

		},

		onForcastSelect: function (event) {

			const oTable = this.byId("idDetailForecast");
			const selRows = oTable.getSelectedIndices();

			const selData = selRows.reduce(function (acc, row) {
				if (!oTable.getBinding("rows").getContextByIndex(row).getObject().objnr) { return acc; }
				acc.Objnr.push(oTable.getBinding("rows").getContextByIndex(row).getObject().objnr);
				acc.CostItemObjnr.push(oTable.getBinding("rows").getContextByIndex(row).getObject().costItemObjnr);
				return acc;
			}, {
				Objnr: [],
				CostItemObjnr: []
			});

			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/backendfunction", {
				method: "GET",
				urlParameters: {
					Action: "INDEX_CHANGE",
					Name: "DET_CTC",
					Value: JSON.stringify(selData)
				},
				success: function (oData, response) { }
			});
		},

		onReset: function () {
			const skipList = ["col"];
			Util.resetModel(this._oModel, skipList);
			this._oModel.setProperty("/edit", false);
			//		this.fetchData();
		},

		setChangeMode: function (bEdit) {
			this._oModel.setProperty("/edit", bEdit);
			this._oModel.setProperty("/col_dist", []);
			this._oModel.setProperty("/dist_data", []);
			this._oModel.setProperty("/c01", []);

			this.byId("idDetailForecast").clearSelection();

			// if (bEdit) this.byId("idDetailFcasPanel").addStyleClass("editMode");
			// else this.byId("idDetailFcasPanel").removeStyleClass("editMode");
		},

		layoutInit: function () {

			console.log("init layout");

			const oData = Util.getTableColumns("DET_");

			// var sTabVariant = oData[0].Variant.replace(/\W/g, '');

			// this._oModel.oData['profiles'] = Util.getTableVariants('DET_');

			this._oModel.setProperty("/profiles", Util.getTableVariants("DET_"));
			const oColumns = Util.sortColumns(oData);
			const sTableId = "idDetailForecast";

			// this.refreshColumns(oColumns, 'idDetailForecast', "NOVECO.UI5_PMWB_SRV.DetailedForecast", "col", sTabVariant);
			this.setTableColumns(oColumns, sTableId, "NOVECO.UI5_PMWB_SRV.DetailedForecast", "col", this.byId(sTableId));

			this.applyFilter(oColumns);

			if (oData.length !== 0) {
				this.byId("idVarianTreeTable").addCustomData(new sap.ui.core.CustomData({
					key: "profile",
					value: oData[0].Variant
				}));
				this.setFreezColumn(this.byId("idDetailForecast"), oData);
			}

		},

		highlightVariant: function () {
			const oData = Util.getTableColumns("DET_");
			if (oData.length === 0) { return null; }
			const sTabVariant = oData[0].Variant.replace(/\W/g, "");
			return sTabVariant;
		},

		onTreeRowSelected: function (c, e, d) {
			if (!d || !Util.navigationCheck("TAB_DET_CTC_PLAN")) {
				return;
			}
			this.fetchData(true);
			this.byId("idDetailForecast").clearSelection();
			this.getDistrib("GET_HEADER");
		},

		setFreezColumn: function () {
			let fixColIndex = this._oModel.oData.col.findIndex(x => x.ColumnName === "Icon");
			this.byId("idDetailForecast").setFixedColumnCount(++fixColIndex);
		},

		onIconTabBarSelect: function (c, e, d) {

			if (!d || !Util.navigationCheck("TAB_DET_CTC_PLAN")) {
				return;
			}
			Util.setGlobalVar("T1-ACTIVETAB", "TAB_DET_CTC_PLAN", this.getOwnerComponent().getModel("mainModel"));
			this.fetchData(d.getParameter("key") ? true : false);
			this.setChangeMode(Util.editMode());
			this.getDistrib("GET_HEADER");
		},

		onSelectProfile: function (profile, refId) {

			const sTabVariant = profile;
			// oEvent.getSource().getProperty('title');

			this.getOwnerComponent().getModel("mainModel").callFunction(
				"/getProfile", {
				method: "GET",
				urlParameters: {
					report: "/NOVECO/EPM_WORKBENCH",
					handle: "DET_",
					variant: sTabVariant
				},
				success: (oData, response) => {
					const oColumns = Util.sortColumns(oData.results);
					const sTableId = "idDetailForecast";
					this.setTableColumns(oColumns, sTableId, "NOVECO.UI5_PMWB_SRV.DetailedForecast", "col", this.byId(sTableId));
					this.applyFilter(oData.results);
				},
				error: function (oError) { }
			});
		},

		applyFilter: function (oData) {

			this.byId("idPO").setPressed(false);
			this.byId("idV").setPressed(false);
			this.byId("idE").setPressed(false);
			this.byId("idM").setPressed(false);
			// 
			let oFilter = oData.reduce((acc, col) => {
				if (col.FilterValue.length !== 0) {
					acc.push(new Filter(col.ColumnName, sap.ui.model.FilterOperator.EQ, col.FilterValue));
				}
				if (this.byId("id" + col.FilterValue)) {
					this.byId("id" + col.FilterValue).setPressed(true);
				}
				return acc;
			}, []);

			if (oFilter.length > 0) {
				oFilter.push(new Filter("posid", sap.ui.model.FilterOperator.EQ, "*"));
				oFilter = new sap.ui.model.Filter({
					filters: oFilter,
					and: false
				});
			}
			const oTable = this.byId("idDetailForecast");
			oTable.getBinding("rows").filter(oFilter, "Application");
			this.updateSums(oTable);
		},

		onOpenPopover: function (oEvent) {
			persoUtils.onOpenPopover(oEvent, this);
		},

		setTableColumns: function (oData, sTableId, sMetaTable, sColumnDataPath, oTable, bSaveLayout) {

			const param = {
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

		refreshDynColumns: function (oData, idTable, sColumnDataPath) {

			const oTable = this.byId(idTable);

			let fixed = false;
			const processedData = oData.reduce(function (acc, meta) {
				const colList = {};
				if (!meta.tech && !meta.noOut) {
					colList.ColumnName = meta.reptext;
					colList.Visible = meta.tech;
					colList.FieldName = meta.fieldname;
					colList.OutLen = meta.outputlen;
					if (meta.fieldname.slice(0, 3) === "per" && !fixed) { fixed = acc.count; }
					acc.push(colList);
				}
				return acc;
			}, []);

			if (fixed) { oTable.setFixedColumnCount(fixed); }

			this._oModel.setProperty("/" + sColumnDataPath, processedData);

			if (!oTable.getBinding("columns")) {
				oTable.bindColumns({
					path: "/" + sColumnDataPath,
					factory: (sId, oContext) => {

						const oMetadata = {};
						const cObj = oContext.getObject();

						const colName = cObj.ColumnName;
						const colHide = cObj.Visible;

						const dataType = function (isInteger, col) {
							if (isInteger || col === "total" || col.slice(0, 3) === "per") { return "Edm.Decimal"; }
							if (col === "icon" || col === "distType") { return "icon"; }
							return "Edm.String";
						};

						oMetadata.name = cObj.FieldName;
						oMetadata.type = dataType(cObj.IntLen, cObj.FieldName);
						oMetadata["sap:label"] = colName;
						oMetadata.maxLength = cObj.OutLen;

						return this.columnFactory(colName, colHide, oMetadata, idTable + oMetadata.name);

					}
				});
			}
		},

		fetchData: function (reload) {
			const oModel = this.getOwnerComponent().getModel("mainModel");
			const oUrlParameters = {
				action: reload ? "RELOAD" : "PASS",
				parameters: JSON.stringify({
					Action: reload ? "RELOAD" : "PASS"
				})
			};
			oModel.callFunction(
				"/actionDetailFcast", {
				method: "GET",
				urlParameters: oUrlParameters,
				success: (oData, response) => {
					this.updateFcastModel(JSON.parse(oData.actionDetailFcast.jsonString1));
				},
				error: function (oError) { }
			});
		},

		_successOnSubmitChanges: function () {
			sap.ui.getCore().getEventBus().publish("main", "updateModel", this);
		},

		updateFcastModel: function (oData) {
			const oTable = this.byId("idDetailForecast");
			oTable.clearSelection();
			this._oModel.setProperty("/data", oData);
			const tabGroupBy = ["posid"];

			this._oModel.setProperty("/rows", Util.doGroup1(tabGroupBy, this._oModel.oData.data, this._oModel.oData.col));
			this.updateSums(oTable);
			Util.setBusyTabPanel(false);

		},

		setNavControls: function (changes_made) {

			Util.ProjectTree().getShowOverlay(changes_made);
			// this.byId('idDetailForecast').setShowOverlay(changes_made);

			const oTabBar = Util.getIconTabBar();
			if (changes_made) { $($(oTabBar.getDomRef()).children()[0]).addClass("avoid-clicks"); }
			else { $($(oTabBar.getDomRef()).children()[0]).removeClass("avoid-clicks"); }

			// oTabBar.getItems().forEach(function (tab) {
			// 	if (tab.getKey() !== oTabBar.getSelectedKey())
			// 		tab.setEnabled(changes_made ? false : true);
			// });
		},

		getDistrib: function (action) {
			const urlParam = {};
			// urlParam['Action'] = action;
			// urlParam['FieldName'] = '';
			// urlParam['FieldValue'] = '';
			// urlParam['Row'] = 0;

			urlParam.action = action;
			urlParam.parameters = JSON.stringify({
				// FieldName: '',
				// FieldValue: '',
				Row: 0
			});

			const oModel = this.getOwnerComponent().getModel("mainModel");
			oModel.callFunction(
				// '/detailedFcastDist', {
				"/actionDetailFcast", {
				method: "GET",
				urlParameters: urlParam,
				success: (oData, response) => {
					switch (urlParam.action) {
						case "GET_HEADER":
							if (oData.actionDetailFcast.jsonString4.length > 0) { this._oModel.setProperty("/ui", JSON.parse(oData.actionDetailFcast.jsonString4)); }
							this.setNavControls(this._oModel.oData.ui.ischanged);
							break;
						case "DIST_QTY":
						case "DIST_VALUE":
						case "ADD_YEAR":
						case "DISTRIB":
							const oColumns = oData.actionDetailFcast.jsonString2.length > 0 ? JSON.parse(oData.actionDetailFcast.jsonString2) : [];
							oColumns.forEach(function (row) {
								row.fieldname = row.fieldname.toLowerCase().replace(/_+(.)/g, function (x, y) {
									return y.toUpperCase();
								});
							});
							this._oModel.setProperty("/dist_data", oData.actionDetailFcast.jsonString2.length > 0 ? JSON.parse(oData.actionDetailFcast.jsonString1) : []);
							this.refreshDynColumns(oColumns, "idDetForecastDist", "col_dist");
							this.setGraph();
							break;
						case "DIST_CHANGE":
							this._oModel.setProperty("/dist_data", oData.actionDetailFcast.jsonString1.length > 0 ? JSON.parse(oData.actionDetailFcast.jsonString1) : []);
					}
				}
			});
		},

		setGraph: function () {

			// const chart_data = this._oModel.oData.col_dist.reduce(function (acc, row) {
			// 	if (row.FieldName.indexOf("per") === 0) {
			// 		acc.push({
			// 			period: row.ColumnName,
			// 			value: this._oModel.oData.dist_data[1][row.FieldName]
			// 		});
			// 	}
			// 	return acc;
			// }.bind(this), []);
			const chart_data = this._oModel.oData.col_dist
				.filter(x => x.FieldName.indexOf("per") === 0)
				.map(row => ({
					period: row.ColumnName,
					value: this._oModel.oData.dist_data[1][row.FieldName]
				}));

			const oDataset = new sap.viz.ui5.data.FlattenedDataset({
				dimensions: [{
					name: "Period",
					value: "{period}"
				}],
				measures: [{
					name: "Value",
					value: "{value}"
				}],
				data: {
					path: "/c01"
				}
			});

			const feedValue = new sap.viz.ui5.controls.common.feeds.FeedItem({
				"uid": "valueAxis",
				"type": "Measure",
				"values": ["Value"]
			}),
				feedCategory = new sap.viz.ui5.controls.common.feeds.FeedItem({
					"uid": "categoryAxis",
					"type": "Dimension",
					"values": ["Period"]
				});

			const feeds = [feedValue, feedCategory];

			const oProperties = {
				legend: {
					visible: false
				}
			};

			this.getView().byId("idDetFcastVizFrame").vizUpdate({
				feeds: feeds,
				data: oDataset,
				properties: oProperties
			});

			this._oModel.setProperty("/c01", chart_data);

		},

		onSelectionChange: function (event) {
			this.getDistrib(event.getParameter("selectedItem").getKey());
		},

		onAction: function (event) {

			const urlParam = {};
			const action = event.getSource().data("Action");

			if (action === "DISTRIB" || action === "ADD_YEAR") {
				this.getDistrib(action);
				return;
			}

			const oTable = this.byId("idDetailForecast");
			const selRows = this.byId("idDetailForecast").getSelectedIndices();

			const selData = selRows.reduce(function (acc, row) {
				acc.Objnr.push(oTable.getBinding("rows").getContextByIndex(row).getObject().objnr);
				acc.CostItemObjnr.push(oTable.getBinding("rows").getContextByIndex(row).getObject().costItemObjnr);
				return acc;
			}, {
				Objnr: [],
				CostItemObjnr: []
			});

			urlParam.action = event.getSource().data("Action");
			urlParam.parameters = JSON.stringify({
				objnr: selData.Objnr.join(),
				costItemObjnr: selData.CostItemObjnr.join()
			});
			// urlParam['FieldName'] = '';
			// urlParam['FieldValue'] = '';
			// urlParam['Objnr'] = selData.Objnr.join();
			// urlParam['CostItemObjnr'] = selData.CostItemObjnr.join();
			// backFunction = "/detailedFcast";

			const oModel = this.getOwnerComponent().getModel("mainModel");
			oModel.callFunction(
				"/actionDetailFcast", {
				method: "GET",
				urlParameters: urlParam,
				success: (oData, response) => {

					const changeTabIconIndex = function (command) {
						const oNavTabBar = Util.getIconTabBar();
						oNavTabBar?.setSelectedKey("TAB_FORECAST");
						oNavTabBar?.fireSelect();
					};
					if (urlParam.action === "CONFIRM") {
						this._successOnSubmitChanges(this);
					}
					if (urlParam.action === "CANCEL" || urlParam.action === "CONFIRM") {
						this.setNavControls(false);
						changeTabIconIndex();
						this._oModel.setProperty("/ui", []);
						this._oModel.setProperty("/dist_data", []);
						this._oModel.setProperty("/c01", []);
					} else {
						this.updateFcastModel(JSON.parse(oData.actionDetailFcast.jsonString1));
					}
				},
				error: function (oError) { }
			});
		},

		onToggle: function (event) {

			const sControlId = event.getParameter("id");
			const bPressed = event.getParameter("pressed");

			if (sControlId.indexOf("idView") >= 0) {
				this.byId("mainSpliter").setSize(bPressed ? "100%" : "40%");
			} else {
				this.byId("idPO").setPressed(sControlId.indexOf("idPO") >= 0 ? bPressed : false);
				this.byId("idV").setPressed(sControlId.indexOf("idV") >= 0 ? bPressed : false);
				this.byId("idE").setPressed(sControlId.indexOf("idE") >= 0 ? bPressed : false);
				this.byId("idM").setPressed(sControlId.indexOf("idM") >= 0 ? bPressed : false);

				const oFilter = [];
				let oFilterToSetOnTheTable = [];
				const oTable = this.byId("idDetailForecast");

				if (bPressed) {
					oFilter.push(new Filter("kalka", sap.ui.model.FilterOperator.EQ, event.getSource().data("Filter")));
					oFilter.push(new Filter("posid", sap.ui.model.FilterOperator.EQ, "*"));
					oFilterToSetOnTheTable = new sap.ui.model.Filter({
						filters: oFilter,
						and: false
					});
				}

				oTable.getBinding("rows").filter(oFilterToSetOnTheTable, "Application");
				this.updateSums(oTable);
			}
		},

		updateSums: function (oTable) {

			const rootNodes = oTable.getBinding("rows").getRootContexts();
			rootNodes.forEach(function (node, index, nodesArray) {

				// reset to 0 totals
				const sumLine = node.getObject();
				Object.keys(sumLine).forEach(function (row) {
					if (typeof sumLine[row] === "number") { sumLine[row] = 0; }
				});
				let rowContext;

				if (nodesArray.length !== index + 1) {

					const oTab = this.byId("idDetailForecast");
					let scope = sumLine.nodes;
					if (sumLine.nodes && oTab.getBinding("rows").oCombinedFilter) {
						const filter = oTab.getBinding("rows").oCombinedFilter.aFilters.find(y => y.sPath === "kalka");
						scope = sumLine.nodes.filter((x) => {
							if (filter && x.kalka === filter.oValue1) { return x; }
							return null;
						});
					}
					rowContext = scope.reduce(function (acc, child) {
						Object.keys(acc).forEach(function (row) {
							if (typeof acc[row] === "number") {
								acc[row] = acc[row] + +child[row];
							}
						});
						return acc;
					}, node.getObject());
				} else {
					nodesArray.pop();
					rowContext = nodesArray.reduce(function (acc, subSumRow) {

						Object.keys(sumLine).forEach(function (row) {
							if (typeof sumLine[row] === "number") {
								sumLine[row] = sumLine[row] + +subSumRow.getObject()[row];
							}
						});
						return acc;
					}, node.getObject());

				}
				node.getModel().setProperty(node.getPath(), rowContext);
			}, this);
		},

		setupTable: function (idTable, sRowsPath) {
			const oTable = this.byId(idTable);
			oTable.bindRows({
				path: sRowsPath,
				parameters: {
					arrayNames: ["nodes"]
				}
			});
		},

		onPersoButtonPressed: function (oEvent) {
			const idTable = "idDetailForecast";
			this["_oTPC" + idTable].openDialog(persoUtils.get_oTPC_dialog_params());
		},

		onPersoRestore: function (oEvent) {

			// var idTable = "idDetailForecast";
			// Util.onPersoRestore(this["_oTPC" + idTable]);

			const id = "idDetailForecast";
			const perso = this["_oTPC" + id];
			const param = constParam.persoHandle.call(this, id);
			perso.getPersoService().delPersData();
			perso.getPersoService().selectProfile(this._oModel.oData[param.colPath].find(x => x.TableName === param.handle).Variant, param,
				this);

		},

		handleTableValueHelpConfirm: function (e) {
			const s = e.getParameter("selectedItem");
			if (s) {
				this.byId(this.inputId).setValue(s.getBindingContext().getObject().Bname);
				this.readRefresh(e);
			}
			this.oDialog.getBinding("items").filter([]);
			this.oDialog.destroy();
		},

		handleTableValueHelpSearch: function (e) {
			let oFilter;

			const sValue = e.getParameter("value");
			switch (e.getSource().getBinding("items").getPath()) {
				case "/f4pernrSet":
					oFilter = new Filter("Nachn", sap.ui.model.FilterOperator.Contains, sValue.toUpperCase());
					break;
				case "/F4werksSet":
					oFilter = new Filter("Werks", sap.ui.model.FilterOperator.Contains, sValue.toUpperCase());
					break;
				default:
					return;
			}

			const oBinding = e.getSource().getBinding("items");
			oBinding.filter([oFilter]);
		},

		_configF4Dialog: function (oCell) {
			let listTemplate, path;

			switch (oCell.data("fldName")) {
				case "Pernr":
					path = "/f4pernrSet";
					listTemplate = {
						title: "{Pernr}",
						description: "{Vorna} {Nachn}"
					};
					break;
				case "Werks":
					path = "/F4werksSet";
					listTemplate = {
						title: "{Werks}",
						description: "{Name1}"
					};
					break;
				default:
					return;
			}
			const oTableStdListTemplate = new sap.m.StandardListItem(listTemplate);
			this._oDialog.unbindAggregation("items");
			this._oDialog.bindAggregation("items", {
				path: path,
				template: oTableStdListTemplate,
			});
		},

		columnFactory: function (sId, sHide, oContext, sColId) {

			const sName = oContext.name;
			const sType = oContext.type;
			const sLabel = oContext["sap:label"];
			const bVisible = oContext["sap:visible"] !== "false" && !sHide;
			let iLen = oContext.maxLength;
			let sColumnWidth;

			iLen = iLen ? parseInt(iLen, 10) : 7;

			switch (sName) {
				case "icon":
				case "distType":
					sColumnWidth = "2rem";
					break;
				case "costObject":
					sColumnWidth = "5rem";
					break;
				case "description":
					sColumnWidth = "11rem";
					break;
				case "total":
					sColumnWidth = "7rem";
					break;
				default:
					if (sName.slice(0, 3) === "per") { sColumnWidth = "7rem"; }
					else if (iLen >= 15) {
						sColumnWidth = "11rem";
					} else if (iLen >= 7) {
						sColumnWidth = "8rem";
					} else if (iLen >= 6) {
						sColumnWidth = "5rem";
					} else {
						sColumnWidth = "3rem";
					}
			}

			const textFld = new sap.m.Text({
				text: {
					path: sName,
					type: sType.indexOf("Decimal") >= 0 ? Util.floatType(2) : new sap.ui.model.type.String()
				},
				wrapping: false,

			}).addStyleClass("novTxtLeftMargin");

			const linkFldFcastPosid = new sap.m.Link({
				text: {
					path: sName,
					type: new sap.ui.model.type.String()
				},
				emphasized: true,
				press: function (oEvent) {
					const cellValue = oEvent.getSource().getText();
					Util.navigateTreeByPosid(cellValue);
				}
			}).addStyleClass("hyperLinkColor novLnkMargin");

			const triggerHyperLink = (oEvent, sColName) => {

				const sIndex = oEvent.getSource().getParent().getIndex();

				const oTableContext = this.byId("idDetailForecast").getContextByIndex(sIndex);
				const uniqKey = [oTableContext.getProperty("objnr"), oTableContext.getProperty("kstar"), sColName, "detctcforecast"].toString();

				this.getOwnerComponent().getModel("mainModel").callFunction(
					"/backendfunction", {
					method: "GET",
					urlParameters: {
						Action: "DRILDOWN",
						Name: "DRILDOWN",
						Value: uniqKey
					},
					success: function (oData, response) {
						if (oData.results[0].Value) {
							const UrlString = Util.getHostUrl() + uniqKey + ";L_CTRL-LOW=" + "detctcforecast";
							// sap.m.URLHelper.redirect(UrlString, true);
							window.open(UrlString, "_blank");
						}
					},
					error: function (oError) { }
				});

			};

			const lnkDrilDown = new sap.m.Link({
				text: {
					path: sName,
					type: sName === "posid" || sName === "actName" ? new sap.ui.model.type.String() : Util.floatType() //oNumberFormat
				},
				enabled: {
					path: "posid",
					formatter: function (v) {
						return !v || sName === "posid" ? true : false;
					}
				},
				press: function (oEvent) {
					triggerHyperLink(oEvent, sName);
				}
			}).addStyleClass("hyperLinkColor novLnkMargin");

			const isHyperlink = function (fldName) {
				if (sName === "actualCost") {
					return true;
				} else {
					return false;
				}
			};

			const iconFld = new sap.ui.core.Icon({
				src: {
					parts: [{
						path: "Icon"
					}, {
						path: "icon"
					}],
					formatter: function (icon, Icon) {
						if (icon === "@BL@" || Icon === "@BL@") { return "sap-icon://sales-order"; }
						if (icon === "@FD@" || Icon === "@FD@") { return "sap-icon://lead"; }
						if (icon === "@K4@" || Icon === "@K4@") { return "sap-icon://shipping-status"; }
						if (icon === "@AT@" || Icon === "@AT@") { return "sap-icon://extra/icon-material"; }
						return null;
					}
				},
				color: "#495e70",
				// width: "30px",
				visible: true,
			});

			const isIcon = ["Icon", "icon"].includes(sName);

			const isShowSuggestion = ["kalka", "lstar", "kostl", "arbpl", "werks", "pernr"].includes(sName);
			const isValueHelp = ["kalka", "pernr", "kostl", "lstar", "meeht", "ekorg", "ekgrp", "lifnr", "arbpl"].includes(sName);
			const editableNames1 = ["pernr", "kostl", "lstar", "shText", "estCtc", "preis", "kalka", "estQtc", "per", "ekorg", "ekgrp", "menge", "lifnr", "matkl", "lgort", "matnr", "snum"];
			const isEditable = [...editableNames1, "poVowdPrct", "poAccruedOwaer", "poCtcOwaer", "meeht", "poCtcTwaer", "poAccruedTwaer", "Werks", "delivDate", "meins", "arbpl"].includes(sName);
			const isTextOnlyField = ["shText", "kostl", "lstar", "kalka"].includes(sName);

			const changeVal = (event) => {

				const sBindInfoParam = event.getId() === "change" ? "value" : "selected";
				const row = event.getSource().getBindingContext().getObject(); // this.byId("idDetailForecast").getModel().getProperty(sPath);

				const fieldChanged = event.getSource().data("fldName").toUpperCase();
				// event.getSource().getBindingInfo(sBindInfoParam).binding.getPath().toUpperCase();

				const domReference = $(event.getSource().getDomRef());
				const oTable = $(domReference.parentsUntil("table")[domReference.parentsUntil("table").length - 1]).parent().control()[0];

				const tabId = oTable.getId();
				// event.getSource().getParent().getTable().getId();

				const validValue = sBindInfoParam === "value" ? Util.numberValidation(event, isTextOnlyField || isValueHelp) : event.getParameter(
					"selected");
				if (!validValue && !isValueHelp) { return; }

				const urlParam = {};
				const params = {};

				urlParam.action = tabId.indexOf("idDetForecastDist") >= 0 ? "DIST_CHANGE" : "CHANGE";
				params.FieldName = fieldChanged;
				params.FieldValue = validValue ? validValue : event.getSource().getDOMValue();

				if (urlParam.action === "DIST_CHANGE") {

					params.row = $(domReference.parentsUntil("tbody")[domReference.parentsUntil("tbody").length - 1]).index() + 1;
				} else {
					params.objnr = row.objnr;
					params.costItemObjnr = row.costItemObjnr;
				}
				urlParam.parameters = JSON.stringify(params);

				const oModel = this.getOwnerComponent().getModel("mainModel");
				oModel.callFunction(
					"/actionDetailFcast", {
					method: "GET",
					urlParameters: urlParam,
					success: (oData, response) => {
						if (urlParam.action === "DIST_CHANGE") {
							this._oModel.setProperty("/ui", JSON.parse(oData.actionDetailFcast.jsonString4));
							this._oModel.setProperty("/dist_data", JSON.parse(oData.actionDetailFcast.jsonString1));
							this.setGraph();
							this.setNavControls(this._oModel.oData.ui.ischanged);

						} else {
							this.updateFcastModel(JSON.parse(oData.actionDetailFcast.jsonString1));
							this.getDistrib("GET_HEADER");
						}
					},
					error: function (oError) { }
				});

			};

			const getSuggestionItems = function () {
				let sPath;
				switch (sName) {
					case "lstar":
						sPath = "/lstar";
						break;
					case "kalka":
						sPath = "/kalka";
						break;
					case "kostl":
						sPath = "/kostl";
						break;
					case "matkl":
						sPath = "/matkl";
						break;
					case "arbpl":
						sPath = "/arbpl";
						break;
					case "werks":
						sPath = "/werks";
						break;
					case "pernr":
						sPath = "Mainmodel>/f4pernrSet";
						break;
					default:
						return null;
				}
				return {
					path: sPath,
					templateShareable: true,
					template: new sap.ui.core.ListItem({
						text: "{text}",
						key: "{text}",
						additionalText: "{additionalText}"
					})
				};
			};

			const setAlligment = function (type) {
				if (isIcon) { return "Center"; }
				if (!type) { return "Begin"; }
				if (type.indexOf("Decimal") >= 0) { return "End"; }
				if (type.indexOf("Icon") >= 0 || type.indexOf("icon") >= 0) { return "Center"; }
				return "Begin";
			};

			const valueHelpRequest = function (oEvent) {
				valueHelp.openValueHelp(oEvent);
			};

			const inputTextField = function (val) {

				const oText = new sap.m.Text({
					text: {
						path: sName,
						type: sType.indexOf("Decimal") >= 0 ? Util.floatType() : new sap.ui.model.type.String()
					},
					wrapping: false,
					visible: {
						path: "posid",
						formatter: function (v) {
							return v ? true : false;
						}
					},
				}).addStyleClass("novTxtLeftMargin");

				const oInput = new Input({
					value: {
						parts: [{
							path: sName,
							type: sType.indexOf("Decimal") >= 0 ? Util.floatType() : new sap.ui.model.type.String()
						}, {
							path: "posid"
						}],
						formatter: function (value, posid) {
							return value;
						}
					},
					inputColorMode: {
						normal: "#f7f7f7",
						edit: "#ffffff",
						fixed: "aliceblue"
					},

					editable: {
						parts: [{
							path: "header>/ctrl/edit"
						}, {
							path: "kalka"
						}],
						formatter: function (bEdit, kalka) {
							if (!bEdit) {
								return false;
							}
							if (kalka === "PO") {
								return ["poVowdPrct", "poCtcTwaer", "poCtcOwaer", "poAccruedTwaer", "poAccruedOwaer"].includes(sName);
							}
							if (kalka === "E" || kalka === "P" || kalka === "R") {
								return ["kakla", "estCtc", "estQtc", "preis", "kostl", "lstar", "arbpl", "Werks", "pernr", "shText"].includes(sName);
							}
							if (kalka === "V") {
								return ["kalka", "Werks", "matkl", "meeht", "meins", "estCtc", "estQtc", "menge", "preis", "shText", "pernr", "lifnr", "ekorg", "ekgrp", "lgort", "delivDate", "poAccruedTwaer", "poAccruedOwaer"].includes(sName);
							}
							if (kalka === "M") {
								return ["kalka", "estCtc", "estQtc", "menge", "preis", "matnr", "Werks", "lifnr", "ekorg", "ekgrp", "lgort", "delivDate", "poAccruedTwaer", "poAccruedOwaer", "meins"].includes(sName);
							}
							if (kalka === "S") {
								return ["kalka", "estCtc", "estQtc", "menge", "preis", "snum", "Werks", "lifnr", "ekorg", "ekgrp", "lgort", "delivDate", "poAccruedTwaer", "poAccruedOwaer", "meins"].includes(sName);
							}
							if (kalka === "PR") {
								return false;
							}
							return ["kalka", "estCtc", "estQtc", "preis", "shText", "matnr", "snum", "Werks", "lifnr", "ekorg", "ekgrp", "lgort", "delivDate", "matkl", "meeht", "poAccruedTwaer", "poAccruedOwaer", "pernr", "kostl", "lstar", "arbpl"].includes(sName);
						}
					},
					visible: {
						path: "posid",
						formatter: function (v) {
							return !v ? true : false;
						}
					},
					showSuggestion: isShowSuggestion,
					showValueHelp: isValueHelp,
					valueHelpRequest: function (oEvent) {
						valueHelpRequest(oEvent, sName);
					},
					suggestionItems: getSuggestionItems(),
					change: changeVal,
					textAlign: setAlligment(sType)
				})
					.addCustomData(new sap.ui.core.CustomData({
						key: "fldName",
						value: sName
					}));

				const oHbox1 = new sap.m.HBox(sColId + "HBox1", {
					items: [
						oInput,
						oText
					],
					justifyContent: sap.m.FlexJustifyContent.End
				}).addStyleClass("novFlexStretch");
				return oHbox1;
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

				// eslint-disable-next-line no-nested-ternary
				template: isEditable ? inputTextField() : (sName === "posid" || sName === "actName") ? linkFldFcastPosid : isHyperlink(
					sName) ? lnkDrilDown : isIcon ? iconFld : textFld,

				hAlign: setAlligment(sType)
			});

		}

	});

});