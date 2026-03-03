sap.ui.define([
	"sap/ui/events/KeyCodes",
	"./constParam",
	"./persoUtils",
	"sap/ui/table/TablePersoController",
], function (keyCodes, constParam, persoUtils, TablePersoController) {
	"use strict";
	let oFocusElement;
	let bDataJustUpdated;
	let oProjectTreeTable;
	let oIconTabBar;
	let sPath;
	let sObjnr;
	let sProjectId;
	let sPspid;
	let sPos = -1;
	let sRevenue;
	let sUrl;
	let rfcUrl;
	let bSave = false;
	let oTreePanel;
	let oTabPanel;
	let fcastChangeParam = {};
	let oTableVariants;
	let oTableColumns;
	let bEdit;
	let _page;
	let _appView;
	let mainModel;
	let _textModel;
	let _i18nModel;
	let ui5_version;
	let currency = "USD";
	let dateFormat = "dd/MM/yyyy";
	const appTest = false;

	return {

		onExit: function () {

			this.oFocusElement = null;
			bDataJustUpdated = null;
			oProjectTreeTable = null;
			oIconTabBar = null;
			sPath = null;
			sObjnr = null;
			sProjectId = null;
			sPspid = null;
			sPos = -1;
			sRevenue = null;
			sUrl = null;
			bSave = false;
			oTreePanel = null;
			oTabPanel = null;
			fcastChangeParam = {};
			oTableVariants = null;
			oTableColumns = null;
			bEdit = null;
			_page = null;
			_appView = null;

		},

		getDateFormat: function () {
			return dateFormat;
		},

		setDateFormat: function (index) {
			dateFormat = constParam.getDateFormat(index);
		},

		getCurrency: function () {
			return currency;
		},

		setCurrency: function (sCurrency) {
			currency = sCurrency;
		},

		ui5_version: function () {
			const oConfig = sap.ui.getCore().getConfiguration();
			const oVersion = oConfig.getVersion();
			ui5_version = oVersion.getMinor();
			console.log("UI5: " + oVersion.getMajor() + "." + oVersion.getMinor() + "." + oVersion.getPatch());
		},

		isAlloc: function (status) { // 1 res allocation, 2 cap allocation, 3 res and cap allocation 
			const statBin = (status >>> 0).toString(2).padStart(2, "0");
			return {
				res: +statBin.slice(0, 1) === 1,
				cap: +statBin.slice(1) === 1
			};
		},

		oDataModel: function (oModel) {
			if (oModel) {
				mainModel = oModel;
			}
			return mainModel;
		},

		setTextModel: function (oModel) {
			_textModel = oModel;
		},

		setI18nModel: function (oModel) {
			_i18nModel = oModel;
		},

		setLocationSettings: function (groupingSeparator, decimalSeparator) {
			this.groupingSeparator = groupingSeparator;
			this.decimalSeparator = decimalSeparator;
		},

		getLocationSettings: function () {
			return { groupingSeparator: this.groupingSeparator, decimalSeparator: this.decimalSeparator };
		},

		from_camel_to_underscore: function (str) {
			return str.replace(/(?:^|\.?)([A-Z])/g, function (x, y) {
				return "_" + y.toLowerCase();
			}).replace(/^_/, "").toUpperCase();
		},

		resText: function (param) {
			let label = this.metaText(param, "textPool");
			if (!label) { label = this.metaText(param); }
			return label;
		},

		metaText: function (label, sType = "textLabels") {
			if (!label) { return null; }
			const text = _textModel.getProperty("/" + sType + "/" + label);
			return text || null;
		},

		i18nText: function (label) {
			const resBudle = _i18nModel?.getResourceBundle();
			return resBudle?.getText(label);
		},

		getLabelFromMetadata: (fieldName, metaTable) => {
			const oEntity = mainModel.getMetaModel().getODataEntityType(metaTable);
			const label = oEntity.property.find(row => row.name === fieldName)?.["sap:label"];
			return label || fieldName;
		},
		metadataColumns: function (sMetaTable, context) {
			const oDataModel = context.getOwnerComponent().getModel("mainModel");
			const oEntity = oDataModel.getMetaModel().getODataEntityType(sMetaTable);
			const oJSONModel = new sap.ui.model.json.JSONModel({
				"Selection": oEntity.property
			});
			const collection = oJSONModel.getData().Selection;
			return collection
				.filter(item => item["sap:tech"] !== "true")
				.map(row => ({
					name: row.name,
					type: row.type,
					visible: row["sap:visible"] === "true" || !row["sap:visible"],
					label: row["sap:label"],
					length: row.maxLength,
					sum: row["sap:sum"] || row["sap:dosum"]
				}));
		},

		setAppSubTitle: function (sTitle) {
			const renderer = sap.ushell.Container.getRenderer("fiori2");
			renderer.setHeaderTitle(sTitle);
		},

		get_oTPC_dialog_params: function () {
			return {
				contentWidth: "600px"
			};
		},

		editMode: function (mode) {
			if (mode && typeof (mode) === "boolean") {
				bEdit = mode;
			}
			return !!bEdit;
		},

		resetModel: function (oModel, skip = []) {
			Object.keys(oModel.getData()).forEach(model => {
				if (!skip.includes(model)) {
					oModel.setProperty(`/${model}`, null);
				}
			});
		},

		setCurrentPage: function (context) {
			_page = context;
		},

		setAppView: function (oView) {
			_appView = oView;
		},

		showMsg: function (sText, sType = "Information", sWidth, sDuration = 7000) {
			if (!sText) {
				return;
			}
			if (!this._popup) {
				this._popup = new sap.ui.core.Popup(new sap.m.MessageStrip({
					text: sText,
					type: sType,
					showIcon: true,
					customData: [new sap.ui.core.CustomData({
						key: "type",
						value: "message",
						writeToDom: true
					})]
				}).addStyleClass("messageClass"));

				const mSettings = {
					my: "center bottom",
					at: "center bottom",
					of: window,
					offset: "0 -30",
					collision: "fit fit",
				};
				this._popup.setPosition(mSettings.my, mSettings.at, mSettings.of, mSettings.offset, mSettings.collision);
			} else {
				this._popup.getContent().setText(sText);
				this._popup.getContent().setType(sType);
			}

			switch (this._popup.getOpenState()) {
				case "OPEN":
				case "OPENING":
					break;
				case "CLOSED":
				case "CLOSING":
					this._popup.open();
			}
			if (this._messageTimer) { clearTimeout(this._messageTimer); }
			this._messageTimer = setTimeout(() => {
				this._popup.close();
			}, sDuration);
		},

		hideMessage: function () {
			if (this._popup) {
				this._popup.close();
			}
		},

		toolbarMessage: function (sText, sType, sDuration) {

			let color, icon, sClass;

			switch (sType) {
				case "Error":
					color = "#a32424"; //Red
					icon = "sap-icon://message-error";
					sClass = "toolErrorClass";
					break;
				case "Warning":
					color = "#f0a102"; //Yellow
					icon = "sap-icon://message-warning";
					sClass = "toolWarningClass";
					break;
				default:
					icon = "sap-icon://message-information";
					color = "#31824d"; //Green
					sClass = "toolInfoClass";
					break;
			}

			_page.getModel().setProperty("/toolMsg", sText);
			_page.getModel().setProperty("/toolMsgIcon", icon);
			_page.getModel().setProperty("/toolMsgColor", color);

			_page.setShowFooter(true);
			_page.addStyleClass("hideOverflow");
			_page.addStyleClass(sClass);

			this._timer = true;

			setTimeout(() => {
				_page.removeStyleClass("hideOverflow");
				_page.removeStyleClass(sClass);
				_page.getModel().setProperty("/toolMsg", "");
				_page.getModel().setProperty("/toolMsgIcon", "");
				if (this._timer) { _page.setShowFooter(false); }
				this._timer = false;

			}, sDuration);

		},

		blockPanel: function () {
			const blockPanel = this.ProjectTree().getParent();
			const oTabBar = $($(this.getIconTabBar().getDomRef()).children()[0]);
			const oSaveButton = $($(sap.ui.getCore().byId("idSaveButton").getDomRef()));
			const oSideBar = $($(_appView.byId("idSideNavigation").getDomRef()));

			const arg = Array.from(arguments);
			const bActivate = arg[0];
			arg.shift();
			arg.push(oSaveButton);
			arg.push(oTabBar);
			arg.push(oSideBar);

			if (bActivate) {
				blockPanel.addStyleClass("hideBusyIndicator");
				blockPanel.setBusy(true);
			} else {
				blockPanel.removeStyleClass("hideBusyIndicator");
				blockPanel.setBusy(false);
			}
			// extra element to disable;
			arg.forEach(function (row) {
				if (bActivate) { row.addClass("avoid-clicks"); }
				else { row.removeClass("avoid-clicks"); }
			});

		},

		valueToNumber: function (val) {
			const decimalPointSections = val.toString().split(this.decimalSeparator);
			const decimalValue = decimalPointSections.length > 1 ? decimalPointSections[1] : "00";
			const groupingValue = decimalPointSections[0];

			const groupingSections = groupingValue.split(this.groupingSeparator);

			// validation
			const decimalGroupError = decimalPointSections.length > 2;
			const decimalValidationError = decimalValue.includes(this.groupingSeparator);
			const groupingValidationError = groupingSections.some((section, index) => {
				return !!((section.includes(this.decimalSeparator)) || (index !== 0 && groupingSections.length > 1 && section.length !== 3));
			});

			if (decimalGroupError || decimalValidationError || groupingValidationError) {
				return null;
			}
			const outString = `${groupingValue.replace(new RegExp(`\\${this.groupingSeparator}`, "g"), "")}.${decimalValue}`;
			return isFinite(outString) ? Number(outString) : null;
		},

		numberValidation: function (event, passThrough, noCalc) {

			let inputStr = event.getParameter("value");

			if (passThrough) { return inputStr; }

			if (inputStr.length === 0) {
				event.getSource().setValueState(sap.ui.core.ValueState.None);
				return "0.00";
			}
			const firstChar = inputStr.slice(0, 1) === "+" || inputStr.slice(0, 1) === "-" ? inputStr.slice(0, 1) : "";
			const lastChar = inputStr.slice(inputStr.length - 1) === "%" ? "," : "";

			inputStr = firstChar.length > 0 ? inputStr.slice(1) : inputStr;
			inputStr = lastChar.length > 0 ? inputStr.slice(0, inputStr.length - 1) : inputStr;
			inputStr = this.valueToNumber(inputStr);

			if (
				isNaN(+inputStr.slice(inputStr.length - 1)) || //last char is numeric
				isNaN(+inputStr) || // is numeric 
				(noCalc && (firstChar.length > 0 || lastChar.length > 0))
			) {
				event.getSource().setValueState(sap.ui.core.ValueState.Error);
				return null;
			}

			event.getSource().setValueState(sap.ui.core.ValueState.None);
			return firstChar + inputStr + lastChar;

		},

		mapEnterToF2: function (event) {

			if (this._blockKey) { return; }

			if (event.keyCode === keyCodes.ENTER) {
				const e = $.Event("keydown", {
					keyCode: keyCodes.F2 // # key code F2
				});
				$(event.target).trigger(e); // trigger event on document
			}
			if (event.keyCode === keyCodes.ALT) {
				event.preventDefault();
				event.target.focus();
				return;
			}

			if (event.keyCode === keyCodes.ARROW_RIGHT && this._ttt) {
				$(event.target).trigger("focus");
				return;
			}

			if (event.keyCode === keyCodes.TAB) {
				return;
			}
			const isNumeric = function (key) {
				return !!((key && key.length === 1 && key.match(/[0-9+-]/g)) || (key === "Delete"));
			};

			const isAlpha = function (key) {
				return (key && key.length === 1 && key.match(/[A-Za-z0-9+-]/g)) || (key === "Delete");
			};

			if ((event.target.nodeName !== "INPUT" && isNumeric(event.key)) ||
				(event.target.nodeName !== "INPUT" && $(event.target.firstChild.firstElementChild).hasClass("txtOnly") && isAlpha(event.key))) {

				this._blockKey = true;

				const f2event = $.Event("keydown", {
					keyCode: keyCodes.F2 // # key code F2
				});
				$(event.target).trigger(f2event);

				if (event.keyCode === keyCodes.DELETE) {
					this._deleteKey = true;
				} else {
					this._deleteKey = false;
				}

				const keyCodeEvent = $.Event("keydown", {
					keyCode: event.keyCode,
				});
				$(event.target).trigger(keyCodeEvent);

				this._blockKey = false;

			}

		},

		isDelClean: function () {
			return this._deleteKey;
		},

		getChildren: function (oData, topNodePath) {

			const get_children = function (obj, path) {
				let nodes = [];
				if (obj.nodes) {
					obj.nodes.forEach(function (node, index) {
						const p = path + "/nodes/" + index;
						node.id = node.Objnr;
						node.path = p;
						nodes.push(node);
						const chArray = get_children(node, p);
						if (chArray) { nodes = nodes.concat(chArray); }
					});
				}
				return nodes;
			};
			const firstNodePath = topNodePath.match(/^\/[^\/]*\//)[0] + "nodes/0"; // '/rows/nodes/0';
			return get_children(oData, firstNodePath.replace(/\/nodes\/\d{1,3}$/, ""))
				.sort(function compare(a, b) {
					if (a.path < b.path) {
						return -1;
					}
					if (a.path > b.path) {
						return 1;
					}
					return 0;
				})
				.filter(function (row) {
					return row.path.indexOf(topNodePath) >= 0;
				});
		},

		expandFromNode: function (nodeIndex, oTree) {

			const oDataPath = oTree.getBinding().getPath().slice(1);
			const nodePath = oTree.getContextByIndex(nodeIndex).getPath();
			const nodes = this.getChildren(oTree.getModel().oData[oDataPath], nodePath);
			nodes.forEach(function (row, index) {
				oTree.expand(nodeIndex + index);
			});
		},

		dateToAbap: function (d) {
			if (!d) { return null; }
			const year = d.getFullYear().toString(),
				month = (d.getMonth() + 1).toString().padStart(2, "0"),
				day = d.getDate().toString().padStart(2, "0");
			return year + month + day;
		},

		setAbapToUiTableSetings: function (sType, oData) {
			switch (sType) {
				case "columns":
					oTableColumns = oData;
					break;
				case "variants":
					oTableVariants = oData.sort((a, b) => {
						if (a.Variant < b.Variant) { return -1; }
						else { return 1; }
					});
					break;
			}
		},

		getTableVariants: function (sHandle) {
			if (!sHandle) { return oTableVariants; }
			return oTableVariants.filter(function (v) {
				return v.Handle === sHandle;
			});
		},

		backEndFunction: function (p, callBack) {
			_page.getModel("mainModel").callFunction(
				"/backendfunction", {
				method: "GET",
				urlParameters: {
					Action: p.action,
					Name: p.name,
					Value: p.value
				},
				success: () => {
					if (callBack) {
						callBack();
					}
				}
			});
		},

		setGlobalVar: function (sName, sValue, oModel, successAction) {
			this.backEndFunction({
				action: "SET_GLOBAL_VAR",
				name: sName,
				value: sValue
			}, successAction);
		},

		getTableColumns: function (sHandle) {
			return oTableColumns.filter(function (v) {
				return v.TableName === sHandle;
			}).sort(function (a, b) {
				if (a.Visible === "X") { return 1; }
				if (b.Visible === "X") { return -1; }
				return parseFloat(a.ColumnOrder) - parseFloat(b.ColumnOrder);
			});
		},

		sortColumns: function (col) {

			return col.sort(function (a, b) {
				if (a.Visible === "X") { return 1; }
				if (b.Visible === "X") { return -1; }
				return parseFloat(a.ColumnOrder) - parseFloat(b.ColumnOrder);
			});
		},

		setFreezColumn: function (oTable, oColumns) {
			if (!oColumns || oColumns.length === 0) { return; }
			const fixColIndex = oColumns.reduce(function (acc, col, index, array) {
				const prev = !!(index === 0 || (array[index - 1].FixedColumn === "X" && array[index - 1].Visible !== ""));
				return (col.FixedColumn === "X" && col.Visible !== "X" && prev) ? index : acc;
			}, null);
			if (fixColIndex) {
				oTable.setFixedColumnCount(fixColIndex + 1);
			}
		},

		setFcastChgParam: function (oUrlParameters) {
			fcastChangeParam = oUrlParameters;
		},

		getFcastChgParam: function () {
			return fcastChangeParam;
		},

		initFcastChgParam: function () {
			return {
				Action: "",
				ActionField: "",
				ActionValue: "",
				Key: "",
				Kstar: "",
				Objnr: "",
				Parameter1: "",
				Parameter2: ""
			};
		},

		saveBusyPanels: function (pTreePanel, pTabPanel) {
			oTabPanel = pTabPanel;
			oTabPanel.setBusyIndicatorDelay(0);
			oTreePanel = pTreePanel;
		},

		setBusyTreePanel: function (bValue) {
			oTreePanel.setBusy(bValue);
		},

		setBusyTabPanel: function (bValue) {
			oTabPanel.setBusy(bValue);
		},

		saveNeeded: function (bValue) {
			if (bValue !== null) {
				bSave = bValue;
			}
			return bSave;
		},

		setHostUrl: function (Url) {
			sUrl = Url;
		},

		setRFCHostUrl: function (Url) {
			rfcUrl = Url;
		},

		getRfcUrl: function () {
			return rfcUrl;
		},

		getHostUrl: function (sParam) {
			let rUrl;
			switch (sParam) {
				case "ui5_app":
					rUrl = sUrl + "/sap/bc/ui5_ui5/";
					break;
				case "evm_call":
					rUrl = (rfcUrl || sUrl) + "/sap/bc/gui/sap/its/webgui?~transaction=*/NOVECO/EVM_CALL";
					break;
				default:
					rUrl = (rfcUrl || sUrl) + "/sap/bc/gui/sap/its/webgui?~transaction=*/NOVECO/DDSCREEN L_PARAM-LOW=";
			}

			return rUrl;
		},

		revenueFound: function (bValue) {
			if (bValue !== undefined && bValue !== null) { sRevenue = bValue; }
			return sRevenue;
		},

		formatDate: function (oDate, sPattern) {
			const dateFormatSystem = sap.ui.core.format.DateFormat.getDateInstance({
				pattern: sPattern || "yyyyMMdd"
			});
			return dateFormatSystem.format(oDate);
		},

		setFocusElement: function (oElement) {
			oFocusElement = oElement;
		},
		clearFocusElement: function () {
			oFocusElement = null;
		},
		focus: function () {
			if (oFocusElement) {
				oFocusElement.focus();
			}
		},
		setDataJustUpdated: function (bVal) {
			bDataJustUpdated = bVal;
		},
		getDataJustUpdated: function () {
			return bDataJustUpdated;
		},
		setProjectTree: function (oElem) {
			oProjectTreeTable = oElem;
		},
		ProjectTree: function () {
			return oProjectTreeTable;
		},
		navigationCheck: function (sTabId) {
			return sTabId === oIconTabBar.getSelectedKey() && oProjectTreeTable.getSelectedIndex() >= 0;
		},

		getNavigationKey: function () {
			return oIconTabBar ? oIconTabBar.getSelectedKey() : "TAB_PROJECT_KPI";
		},

		setProjPath: function (oPath) {
			sPath = oPath;
			sObjnr = sPath.match("Objnr='([A-Za-z0-9]*)'")[1];
			sProjectId = sPath.match("Identification='([A-Za-z0-9]*)'")[1];
		},
		setProjectId: function (sVal) {
			sProjectId = sVal;
		},

		getProjPath: function () {
			return sPath;
		},
		setObjnr: function (sVal) {
			sObjnr = sVal;
		},

		getObjnr: function () {
			return sObjnr;
		},

		setPspid: function (pspid) {
			sPspid = pspid;
		},

		getPspid: function () {
			return sPspid;
		},

		getProjectId: function () {
			return sProjectId;
		},
		getProjectDescription: function () {
			return oProjectTreeTable?.getModel().oData.oData.find(x => x.Objnr === sObjnr);
		},

		setProjectTreeSelectionIndex: function (i) {
			oProjectTreeTable.setSelectedIndex(i);
		},

		clearProjectTreeSelectionIndex: function () {
			oProjectTreeTable.setSelectedIndex(-1);
		},

		setIconTabBar: function (oElem) {
			oIconTabBar = oElem;
		},

		getIconTabBar: function () {
			return oIconTabBar;
		},

		getTabIndex: function () {
			return oIconTabBar.getSelectedKey();
		},

		saveTreeIndex: function (aPos) {
			sPos = aPos;
		},

		getTreeIndex: function () {
			// if (sPos)
			return sPos;
			//else
			//	return 0;
		},

		urlParamOpenDialog: function (sPspId, sPosId, sPlanPeriod, sVernr, sPspIdTo, sPosIdTo, sPspIdRange, sPosIdRange) {

			const urlParam = {
				PspidRange: sPosIdRange ? sPosIdRange : "",
				PosidRange: sPspIdRange ? sPspIdRange : "",
				Pspid: sPspId ? sPspId : "",
				PspidTo: sPspIdTo ? sPspIdTo : "",
				Posid: sPosId ? sPosId : "",
				PosidTo: sPosIdTo ? sPosIdTo : "",
				PlanPeriod: sPlanPeriod ? sPlanPeriod : "",
				Vernr: sVernr ? sVernr : ""
			};
			return urlParam;
		},

		setIconsPool: function () {
			//  add custom icon to pool
			jQuery.sap.require("sap.ui.core.IconPool");
			sap.ui.core.IconPool.addIcon("icon-top", "extra", "BusinessSuiteInAppSymbols", "e031");
			sap.ui.core.IconPool.addIcon("splitter", "extra", "SAP-icons-TNT", "e067");
			sap.ui.core.IconPool.addIcon("references", "extra", "SAP-icons-TNT", "e04f");
			sap.ui.core.IconPool.addIcon("icon-tv", "extra", "BusinessSuiteInAppSymbols", "e0bc");
			sap.ui.core.IconPool.addIcon("icon-rescheduling", "extra", "BusinessSuiteInAppSymbols", "e0ca");
			sap.ui.core.IconPool.addIcon("icon-material", "extra", "BusinessSuiteInAppSymbols", "e082");
			sap.ui.core.IconPool.addIcon("icon-main-milestone", "extra", "BusinessSuiteInAppSymbols", "e10f");
			sap.ui.core.IconPool.addIcon("icon-line-bar-chart", "extra", "BusinessSuiteInAppSymbols", "e053");
			sap.ui.core.IconPool.addIcon("icon-stock-warehouse", "extra", "BusinessSuiteInAppSymbols", "e132");
			sap.ui.core.IconPool.addIcon("service-task", "extra", "SAP-icons-TNT", "e036");
			sap.ui.core.IconPool.addIcon("workbench", "extra", "SAP-workbench", "e028");
			sap.ui.core.IconPool.addIcon("PD", "extra", "SAP-workbench", "e029");
			sap.ui.core.IconPool.addIcon("NP", "extra", "SAP-workbench", "e02a");
			sap.ui.core.IconPool.addIcon("PR", "extra", "SAP-workbench", "e027");
			sap.ui.core.IconPool.addIcon("NV", "extra", "SAP-workbench", "e025");
			sap.ui.core.IconPool.addIcon("capacity", "extra", "SAP-workbench", "e02b");
			sap.ui.core.IconPool.addIcon("NE", "extra", "SAP-workbench", "e02c");
			sap.ui.core.IconPool.addIcon("aggregator", "extra", "SAP-icons-TNT", "e066");
			sap.ui.core.IconPool.addIcon("icon-section", "extra", "BusinessSuiteInAppSymbols", "e0a3");

			sap.ui.core.IconPool.addIcon("communication-path", "extra", "SAP-icons-TNT", "e05d");
			sap.ui.core.IconPool.addIcon("note-connection", "extra", "SAP-icons-TNT", "e05e");

		},

		onOpenPopover: function (oEvent, context, filter) {

			// var popId = "popover" + oEvent.getParameter("id").match(/[\w\d]*$/)[0];
			const oButton = oEvent.getSource();
			const popId = "_" + oEvent.getSource().getId().replace(/_/g, "").replace(/-/g, "");
			const customData = oButton.getCustomData().find(x => x.getKey() === "profile");

			// create popover
			const Fragment = sap.ui.require("sap/ui/core/Fragment");
			if (!context[popId]) {
				Fragment.load({
					id: popId,
					name: "com.noveco.pmwb.view.f.tableProfile",
					controller: context
				}).then((oPopover) => {

					oPopover.getContent()[0].attachSelect(function (event) {
						const sProfile = event.getParameter("listItem").getBindingContext().getObject().Variant;
						const sHandle = event.getParameter("listItem").getBindingContext().getObject().Handle;
						context.onSelectProfile(sProfile, sHandle, context);
						customData.setValue(sProfile);
						context[popId].close();
					});

					context[popId] = oPopover;
					context.getView().addDependent(context[popId]);

					const oListItems = context[popId].getContent()[0];

					if (filter) { oListItems.getBinding("items").filter(filter); } //apply filter
					if (customData) { oListItems.setSelectedItem(oListItems.getItems().find(x => x.getTitle() === customData.getValue())); } // highlight default selected profile

					context[popId].openBy(oButton);

				});
			} else {
				if (context[popId].isOpen()) {
					context[popId].close();
				} else {
					context[popId].openBy(oButton);
					if (filter) { context[popId].getContent()[0].getBinding("items").filter(filter); }
					const oListItems = context[popId].getContent()[0];
					if (customData) { oListItems.setSelectedItem(oListItems.getItems().find(x => x.getTitle() === customData.getValue())); } // highlight default selected profile
				}
			}
		},

		defaultProfile: function (btn, sVariant, context) {
			const button = typeof (btn) !== "object" ? context.byId(btn) : btn;
			button.addCustomData(new sap.ui.core.CustomData({
				key: "profile",
				value: sVariant
			}));
		},

		getProjHdr: function (oModel, uiModel) {
			oModel.read("/ProjectHdrSet", {
				success: ({ results }) => {
					const statusIcon = constParam.statIcon(results[0].statusIcon);
					const toolBar = {
						btnEdit: !results[0].g_history_display,
						btnSave: this.getProjectId() ? results[0].celemDirty : false,
						btnOpen: true,
						btnRecalc: this.getProjectId() && !results[0].celemDirty && !results[0].g_history_display,
						chgBtnIcon: results[0].changeMode ? "sap-icon://display" : "sap-icon://edit",
						chgBtnText: results[0].changeMode ? "Display" : "Change",
						chgMode: this.getProjectId() ? results[0].changeMode : false,
						progressTab: results[0].progressTab,
						detCtcPlanTab: results[0].detCtcPlanTab,
						riskManagementTab: results[0].riskManagementTab,
						SalesOrdersTab: results[0].salesOrdersTab,
						showPoList: results[0].showPoList,
						overheadsFound: results[0].overheadsFound,
						milestoneTab: results[0].milestoneTab,
						toolBarsActive: true,
						revenueFound: this.revenueFound(),
						statusIcon: statusIcon.icon,
						statusColor: statusIcon.color,
						cashActive: !!results[0].cashActive
					};
					if (this.appTest) {
						toolBar.chgBtnIcon = this.bEdit ? "sap-icon://display" : "sap-icon://edit";
						toolBar.chgBtnText = this.bEdit ? "Display" : "Change";
						toolBar.chgMode = this.bEdit;
					}
					uiModel.setProperty("/toolBar", toolBar);
				},
			});

		},

		doGroup1: function (groupField, tabData, oColumn, parameters = { totalSum: true, subSum: false }) {
			const { totalSum } = parameters;

			if (!groupField) {
				return tabData;
			}
			const groupByList = typeof groupBy === "string" ? [groupField] : groupField;
			const sumLine = oColumn
				.filter(row => row.DoSum === "X")
				.reduce((acc, row) => ({ ...acc, [row.ColumnName]: 0 }), {});
			const sumKeys = [...Object.keys(sumLine), ...groupByList];

			const scopeTotal = (scopeArray, total) => {
				scopeArray.forEach(function (row) {
					sumKeys.forEach(function (key) {
						if (!groupByList.includes(key)) {
							const calculatedSum = total[key] + Number(row[key]);
							total[key] = Number(calculatedSum.toFixed(2));
						} else {
							total[key] = row[key];
						}
					});
				});
				return total;
			};
			const groupedData = (data, field, totalLine) => {
				const grouped = Object.groupBy(data, (item) => item[field]);
				const entries = Object.entries(grouped);
				return entries.map(([key, value]) => {
					const sum = structuredClone(totalLine);
					sum[field] = key;
					sum._sumRow = true;
					return {
						...scopeTotal(value, sum),
						nodes: value.map(({ [field]: _, ...reset }) => reset),
					};
				});
			};

			let output = tabData;
			groupByList.forEach(field => {
				output = groupedData(output, field, sumLine);
			});

			if (totalSum) {
				const totSumRow = scopeTotal(output, structuredClone(sumLine));
				groupByList.forEach(field => {
					totSumRow[field] = "*";
				});
				totSumRow._sumRow = true;
				output.push(totSumRow);
			}
			return output;
		},

		buildTree: function (oData, nodeIdField, parentNodeIdField) {
			const tree = [];
			const mappedArr = {};
			let header = null;
			let arrElem;
			let mappedElem;
			const minParentId = oData.reduce((min, row) => !min || row[parentNodeIdField] < min ? row[parentNodeIdField] : min, null);

			// First map the nodes of the array to an object -> create a hash table.
			for (let i = 0, len = oData.length; i < len; i++) {
				arrElem = oData[i];
				mappedArr[arrElem[nodeIdField]] = Object.assign({}, arrElem);
				mappedArr[arrElem[nodeIdField]].nodes = [];
			}

			for (const id in mappedArr) {
				if (mappedArr.hasOwnProperty(id)) {
					mappedElem = mappedArr[id];
					if (mappedElem[parentNodeIdField] === minParentId && mappedElem[nodeIdField] === minParentId) {
						header = mappedElem;
					} else if (mappedElem[parentNodeIdField] !== minParentId) {
						mappedArr[mappedElem[parentNodeIdField]]?.nodes.push(mappedElem);
					} else {
						tree.push(mappedElem);
					}
				}
			}
			if (header) { // Multiproject
				header.nodes = tree;
			}
			return {
				nodes: header ? [header] : tree
			};
		},

		navigateTree: function (oArg) {
			if (!oArg?.navKey) { return; }

			const oTree = oArg.oTree || oProjectTreeTable;
			const navKey = oArg.navKey;
			const dataPath = oArg.dataPath || "oData";
			const field = oArg.field || "ProjId";

			const oProjectTree = oTree;
			const oTreeData = oProjectTree.getModel().getData()[dataPath];
			if (!oTreeData) { return; }

			// let sParentNode;
			// let sNodeId = null;
			// let sNode = {};
			// const path = [];

			// do {
			// 	sNode = oTreeData.find(element => element[field] === navKey || element.Id === sNodeId);
			// 	if (!sNode) { return; }
			// 	path.splice(0, 0, sNode);
			// 	sNodeId = sNode.ParentId;
			// 	sParentNode = sNode.ParentId;

			// } while (+sParentNode !== 0 || !sNode);

			const path = this.getParents(oTreeData, [], navKey);
			path.forEach(function (element) {

				for (let i = 0; i < oProjectTree.getBinding().getLength(); i++) {
					if (element[field] === oProjectTree.getContextByIndex(i).getObject()[field]) {
						oProjectTree.expand(i);
					}
				}
			});

			let setIndex = -1,
				i = 0;
			do {
				if (oProjectTree.getContextByIndex(i).getObject()[field] === navKey) {
					setIndex = i;
				}
				i = i + 1;
			} while (oProjectTree.getContextByIndex(i) && setIndex === -1);

			oProjectTree.setSelectedIndex(setIndex);

			const visRows = oProjectTree.getVisibleRowCount();
			const firstRow = oProjectTree.getFirstVisibleRow();
			if (setIndex <= firstRow || setIndex >= visRows + firstRow) { oProjectTree.setFirstVisibleRow(setIndex > 0 ? setIndex - 1 : 0); }

		},

		getParents: function (treeData, path, topNode) {
			const node = treeData.find((element) => element.ProjId === topNode || element.Id === topNode);
			if (node) {
				path.splice(0, 0, node);
				if (+node.ParentId === 0) {
					return path;
				}
				this.getParents(treeData, path, node.ParentId);
			}
			return path;
		},

		navigateTreeByPosid: function (navKey, oTree = oProjectTreeTable, dataPath = "oData") {
			const oProjectTree = oTree;
			const oTreeData = oProjectTree.getModel().getData()[dataPath];
			if (!oTreeData) { return; }

			// let sParentNode, sNodeId;
			// let sNode = {};
			// const path = [];

			// do {
			// 	sNode = oTreeData.find((element) => element.ProjId === navKey || element.Id === sNodeId);
			// 	if (!sNode) { return; }
			// 	path.splice(0, 0, sNode);
			// 	sNodeId = sNode.ParentId;
			// 	sParentNode = sNode.ParentId;

			// } while (+sParentNode !== 0 || !sNode);

			const path = this.getParents(oTreeData, [], navKey);
			path.forEach(function (element, index) {

				for (let i = 0; i < oProjectTree.getBinding().getLength(); i++) {
					if (element.ProjId === oProjectTree.getContextByIndex(i).getObject().ProjId) {
						oProjectTree.expand(i);
					}
				}
			});

			let setIndex = -1,
				i = 0;
			do {
				if (oProjectTree.getContextByIndex(i).getObject().ProjId === navKey) {
					setIndex = i;
				}
				i = i + 1;
			} while (oProjectTree.getContextByIndex(i) && setIndex === -1);

			oProjectTree.setSelectedIndex(setIndex);

			const visRows = oProjectTree.getVisibleRowCount();
			const firstRow = oProjectTree.getFirstVisibleRow();
			if (setIndex <= firstRow || setIndex >= visRows + firstRow) { oProjectTree.setFirstVisibleRow(setIndex > 0 ? setIndex - 1 : 0); }
		},

		dynTable: function (oParameters) {

			const { dynTable, myarray, kpiParameters, vShowSumRow, vShowSumCol, vFractionDigits, hideZero } = oParameters;
			const { columnName, columnId } = oParameters.kpiColumns;

			const dynCol = [];
			const dynRows = [];
			const vRow = [];
			const vSumRow = {};

			dynCol.push({
				"columnId": "Name",
				"Buper": "Name"
			});

			if (vShowSumCol) {
				dynCol.push({
					"columnId": "Total",
					"Buper": "Total"
				});
			}

			myarray.forEach(function (element) {
				dynCol.push({
					"columnId": element[columnName],
					"Buper": element[columnId]
				});

				const paramArray = Object.keys(kpiParameters);
				paramArray.forEach((row, index) => {
					if (index > vRow.length - 1) {
						vRow.push({});
						vRow[index].Name = paramArray[index];
						if (vShowSumCol) { vRow[index].Total = "0.00"; }
					}
					if (hideZero) {
						vRow[index][element[columnName]] = !element[Object.values(kpiParameters)[index]] ||
							+element[Object.values(kpiParameters)[index]] === 0 ?
							null : element[Object.values(kpiParameters)[index]];
					} else { vRow[index][element[columnName]] = element[Object.values(kpiParameters)[index]]; }

					if (parseFloat(element[Object.values(kpiParameters)[index]]).toFixed(0) !== "NaN") {
						if (vShowSumCol) { vRow[index].Total = parseFloat(+vRow[index].Total + +element[Object.values(kpiParameters)[index]]).toFixed(2); }

						if (vSumRow[element[columnName]] === undefined) {
							vSumRow[element[columnName]] = "0.00";
							vSumRow.Name = "*";
						}
						vSumRow[element[columnName]] = parseFloat(+vSumRow[element[columnName]] + +element[Object.values(kpiParameters)[index]]).toFixed(
							2);
					} else {
						vRow[index][element[columnName]] = hideZero ? null : "0.00";
					}
				});
			});

			vRow.forEach(function (row) {
				dynRows.push(row);
				Object.keys(row).forEach(function (element) { });
			});

			// Draw Sum Row Line
			if (vShowSumRow === true) {
				dynRows.push(vSumRow);
			}

			if (dynTable.getId().indexOf("idCumPeriodViewTable") >= 0) {
				dynTable.addDelegate({
					onAfterRendering: () => {
						dynTable.getRows().forEach((index) => {
							const id = dynTable.getRows()[index].getId();
							const sName = dynTable.getRows()[index].getCells()[0].getProperty("text");

							switch (sName) {
								case "Cash Out":
								case "Cash Out Cumul.":
									$("#" + id).css("-webkit-text-fill-color", "#980000");
									break;
								case "Cash In":
								case "Cash In Cumul.":
									$("#" + id).css("-webkit-text-fill-color", "#006925");
									break;
								case "Balance":
									for (let i = 1; i < dynTable.getRows()[index].getCells().length; i++) {
										const cellValue = parseFloat(dynTable.getRows()[index].getCells()[i].getText());
										const cellId = dynTable.getRows()[index].getCells()[i].getParent().getId() + "-col" + i;

										if (cellValue > 0) { $("#" + cellId).css("background-color", "#d8ffc0"); }
										else if (cellValue < 0) { $("#" + cellId).css("background-color", "#ffc0c0"); }
										else { $("#" + cellId).css("background-color", "white"); }
									}
									break;
								default:
									$("#" + id).css("-webkit-text-fill-color", "#333333");
							}
						});
					}
				});
			}
			if (dynTable.getId().indexOf("idProgressTable") >= 0) {

				dynTable.addDelegate({
					onAfterRendering: function () {

						dynTable.getRows().forEach((row) => {
							const cells = row.getCells();

							switch (cells[0].getProperty("text")) {
								case "Schedule Var.":
									cells.forEach((cell) => {
										const cellId = cell.getId();
										const cellValue = parseFloat(cell.getText());

										if (+cellValue > 0) { $("#" + cellId).css("color", "#235802"); }
										else if (cellValue < 0) { $("#" + cellId).css("color", "#a90e0e"); }
									});
									break;
								default:
							}
						});
					}
				});
			}
			const oModel = new sap.ui.model.json.JSONModel();
			oModel.setData({
				columns: dynCol,
				rows: dynRows
			});

			dynTable.setModel(oModel);

			if (!dynTable.getBinding("columns")) {
				dynTable.bindColumns("/columns", (index, context) => {
					const sColumnId = context.getObject().columnId;
					return new sap.ui.table.Column({
						id: dynTable.getId() + context.getObject().Buper,
						visible: true,
						grouped: null,
						sortProperty: false,
						filterProperty: false,
						showFilterMenuEntry: false,
						showSortMenuEntry: false,
						width: sColumnId === "Name" ? "10rem" : "8rem",
						label: sColumnId,

						template: new sap.m.Text({
							text: {
								path: sColumnId,
								type: sColumnId !== "Name" ? this.floatType(vFractionDigits) : new sap.ui.model.type.String(),
								formatter: function (val) {
									if (sColumnId !== "Name" && sColumnId !== "Total") { this.addStyleClass("none"); }
									else { this.addStyleClass("initRows"); }

									return val;
								}
							}
						}),
						hAlign: sColumnId === "Name" ? "Begin" : "End"
					});
				});
			}

			dynTable.bindRows({
				path: "/rows"
			});

		},

		jsonDecimalConversion: function (oData, entityName) {
			const numericFields = [];
			const oDataModel = _page.getModel("mainModel");
			const oEntity = oDataModel.getMetaModel().getODataEntityType(entityName);
			oEntity.property.forEach(function (meta) {
				if (meta.type === "Edm.Decimal") {
					numericFields.push(meta.name);
				}
			});
			return oData.map(record => {
				numericFields.forEach(field => {
					record[field] = parseFloat(record[field]);
				});
				return record;
			});
		},

		floatType: function (maxFractionDigits) {
			const floatType = new sap.ui.model.type.Float({
				groupingEnabled: true,
				groupingSeparator: this.groupingSeparator,
				decimalSeparator: this.decimalSeparator,
				minFractionDigits: maxFractionDigits || 0,
				maxFractionDigits: maxFractionDigits || 0,
				preserveDecimals: false,
			});
			if (parseInt(ui5_version, 10) > 60) { floatType.roundingMode = "HALF_CEILING"; }
			return floatType;
		},

		testMode: function () {
			return appTest;
		},

		// Group By Function
		// parameters: array, key
		groupBy: function (array, key) {
			return array.reduce(function (acc, row) {
				acc[row[key]] = row;
				return acc;
			}, {});
		},

		setTableColumns: function (param, colFactory, context) {

			const oData = param.oData,
				oModel = param.oModel,
				sTableId = param.tableId,
				sMetaTable = param.metaTable,
				sColumnDataPath = param.columnDataPath,
				oTable = param.oTable,
				bSaveLayout = !!(typeof (param.bSave) === "undefined" || param.bSave);
			let calcFixedColumns = param.calcFixedColumns === undefined ? true : param.calcFixedColumns;

			let sTabVariant = "";
			const oDataModel = context.getOwnerComponent().getModel("mainModel");
			if (oData && oData.length > 0) {
				oData.sort(function (a, b) {
					return parseFloat(a.ColumnOrder) - parseFloat(b.ColumnOrder);
				});
				sTabVariant = oData[0].Variant ? oData[0].Variant.replace(/\W/g, "") : "";
				oModel.setProperty("/" + sColumnDataPath, oData);
			}
			else {
				calcFixedColumns = false;
				oModel.setProperty("/" + sColumnDataPath, []);
				const oEntity = oDataModel.getMetaModel().getODataEntityType(sMetaTable);
				oEntity.property.forEach(function (meta) {
					const colList = {
						ColumnName: meta.name,
						Visible: false
					};
					oModel.oData[sColumnDataPath].push(colList);
				});
			}
			if (!oTable.getBinding("columns")) {
				oTable.bindColumns({
					path: "/" + sColumnDataPath,
					factory: (sId, oContext) => {
						const colName = oContext.getObject().ColumnName;
						const colHide = oContext.getObject().Visible;

						let oMetadata = {};
						const oEntity = oDataModel.getMetaModel().getODataEntityType(sMetaTable);
						if (oEntity) {
							oMetadata = oEntity.property.find(x => x.name === colName);
						}
						if (colName === "GroupBy" && !oMetadata) {
							oMetadata.name = colName;
							oMetadata.type = "Edm.String";
							oMetadata["sap:label"] = "Period";
							oMetadata.maxLength = 8;
						}
						if (colName === "Eac" && sMetaTable !== "NOVECO.UI5_PMWB_SRV.ProjectNode") {
							oMetadata.name = colName;
							oMetadata.type = "Edm.Decimal";
							oMetadata["sap:label"] = this.i18nText("g_text_eac_l");
							oMetadata.maxLength = 8;
						}
						if (!oMetadata) {
							return null;
						}
						return colFactory(colName, colHide, oMetadata, sTableId + oMetadata.name);
					}
				});
			}

			if (!bSaveLayout) { // === false && bSaveLayout !== undefined) {
				if (calcFixedColumns) { this.setFreezColumn(oTable, oData); }
				return;
			}

			const uniqKey = "_oTPC" + sTableId;

			if (context[uniqKey]) {
				context[uniqKey].destroy();
				context[uniqKey] = null;
			}
			const oUrlParameters = {
				Command: "GET",
				Control_id: sTableId + sTabVariant,
				Value: ""
			};

			oDataModel.callFunction(
				"/appperso", {
				method: "GET",
				urlParameters: oUrlParameters,
				success: (sData) => {
					const sJSON = sData.results[0] ? sData.results[0].PersoString : "{}";
					const oBundle = JSON.parse(sJSON);

					if (oBundle.fixColCount) { oTable.setFixedColumnCount(+oBundle.fixColCount); }
					else { this.setFreezColumn(oTable, oData); }

					context[uniqKey] = new TablePersoController({
						table: oTable,
						persoService: persoUtils.PersoService(sTableId + sTabVariant, {
							actionModel: oDataModel,
							oTable: oTable
						}, sJSON)
					});

				},
				error: function (oError) { }
			});

			oTable.addCustomData(new sap.ui.core.CustomData({
				key: "persoKey",
				value: "PersoTable"
			}));
		},

	};
});