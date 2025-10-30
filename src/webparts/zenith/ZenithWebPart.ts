import * as React from 'react';
// FIX: The project uses React 18, which requires using the createRoot API from 'react-dom/client'.
// The old ReactDOM.render API is deprecated and its types are removed, causing compilation errors.
// We remove the old 'react-dom' import and use 'react-dom/client' instead.
import { type Root, createRoot } from 'react-dom/client';
import { Version } from '@microsoft/sp-core-library';
import {
  IPropertyPaneConfiguration,
  PropertyPaneTextField
} from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import { SPComponentLoader } from '@microsoft/sp-loader';

import * as strings from 'ZenithWebPartStrings';
import Zenith from './components/Zenith';
import { IZenithProps } from './components/IZenithProps';

export interface IZenithWebPartProps {
  description: string;
}

export default class ZenithWebPart extends BaseClientSideWebPart<IZenithWebPartProps> {
  
  // FIX: A private property is added to hold the React root instance,
  // which is necessary for the React 18 rendering and unmounting lifecycle.
  private _root: Root;

  public async onInit(): Promise<void> {
    // Load Bootstrap CSS
    SPComponentLoader.loadCss('https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css');
    SPComponentLoader.loadCss('https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/bootstrap-icons.min.css');

    // Load Bootstrap JS
    await SPComponentLoader.loadScript('https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js', {
      globalExportsName: 'bootstrap'
    });
    
    // FIX: Awaited super.onInit() to ensure the base class initialization completes before proceeding.
    await super.onInit();
  }

  public render(): void {
    // Set theme based on SharePoint context
    const isDarkMode = this.context.isDarkMode;
    this.domElement.setAttribute('data-bs-theme', isDarkMode ? 'dark' : 'light');
    // Ensure body background color matches the theme for a more seamless look
    this.domElement.closest('body')?.classList.add('bg-body-tertiary');


    const element: React.ReactElement<IZenithProps> = React.createElement(
      Zenith,
      {
        description: this.properties.description
      }
    );

    // FIX: Updated rendering logic to use the React 18 createRoot API.
    // This resolves the error "Property 'render' does not exist on type 'ReactDOM'".
    if (!this._root) {
      this._root = createRoot(this.domElement);
    }
    this._root.render(element);
  }

  protected onDispose(): void {
    // FIX: Updated unmounting logic for React 18.
    // This resolves the error "Property 'unmountComponentAtNode' does not exist on type 'ReactDOM'".
    if (this._root) {
      this._root.unmount();
    }
  }

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return {
      pages: [
        {
          header: {
            description: strings.PropertyPaneDescription
          },
          groups: [
            {
              groupName: strings.BasicGroupName,
              groupFields: [
                PropertyPaneTextField('description', {
                  label: strings.DescriptionFieldLabel
                })
              ]
            }
          ]
        }
      ]
    };
  }
}
